import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import {
  mkdir,
  readFile,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const officialDomains = new Set([
  'bir.gov.ph',
  'sss.gov.ph',
  'gsis.gov.ph',
  'philhealth.gov.ph',
  'pagibigfund.gov.ph',
])

function isOfficialUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') {
      return false
    }

    const hostname = url.hostname.toLowerCase()
    return Array.from(officialDomains).some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    )
  } catch {
    return false
  }
}

export function detectSourceChanges(previousState, nextState) {
  const urls = new Set([
    ...Object.keys(previousState ?? {}),
    ...Object.keys(nextState ?? {}),
  ])

  return Array.from(urls).filter(
    (url) => (previousState?.[url] ?? null) !== (nextState?.[url] ?? null),
  )
}

function isIsoDate(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(`${value}T00:00:00Z`))
}

function isDecimal(value) {
  return typeof value === 'string'
    && /^-?\d+(?:\.\d+)?$/.test(value)
    && Number.isFinite(Number(value))
}

function validateSourceProvenance(candidate, errors) {
  for (const sourceKey of ['bir', 'sss', 'gsis', 'philHealth', 'pagIbig']) {
    const source = candidate.sources?.[sourceKey]
    if (!source || typeof source !== 'object') {
      errors.push(`Missing source provenance: ${sourceKey}`)
      continue
    }
    if (typeof source.name !== 'string' || !source.name.trim()) {
      errors.push(`Missing source name: ${sourceKey}`)
    }
    if (typeof source.url !== 'string' || !isOfficialUrl(source.url)) {
      errors.push(`Unofficial or invalid source URL: ${sourceKey}`)
    }
    if (!isIsoDate(source.effectiveDate)) {
      errors.push(`Invalid source effective date: ${sourceKey}`)
    }
  }
}

function validateDecimalFields(section, fields, label, errors) {
  if (!section) {
    return
  }
  for (const field of fields) {
    if (!isDecimal(section[field]) || Number(section[field]) < 0) {
      errors.push(`Invalid ${label} data: ${field}`)
    }
  }
}

function validateBracketFields(bracket, index, errors) {
  for (const field of [
    'lowerInclusive',
    'upperExclusive',
    'fixedTax',
    'excessOver',
    'excessRate',
  ]) {
    if (field === 'upperExclusive' && bracket[field] === null) {
      continue
    }
    if (!isDecimal(bracket[field]) || Number(bracket[field]) < 0) {
      errors.push(`Invalid BIR bracket ${index}: ${field}`)
    }
  }
}

function validateBracketBounds(bracket, index, bracketCount, previousUpper, errors) {
  const lower = Number(bracket.lowerInclusive)
  const upper = bracket.upperExclusive === null
    ? null
    : Number(bracket.upperExclusive)

  if (index === 0 && lower !== 0) {
    errors.push('BIR brackets must start at zero')
  }
  if (upper !== null && upper <= lower) {
    errors.push(`Invalid BIR bracket bounds at ${index}`)
  }
  if (index > 0 && String(previousUpper) !== String(bracket.lowerInclusive)) {
    errors.push(`BIR brackets are not contiguous at ${index}`)
  }
  if (upper === null && index !== bracketCount - 1) {
    errors.push('Only the final BIR bracket may have no upper bound')
  }

  return upper
}

function validateBirBrackets(brackets, errors) {
  if (!Array.isArray(brackets) || brackets.length === 0) {
    errors.push('BIR brackets are required')
    return
  }

  let previousUpper = null
  for (let index = 0; index < brackets.length; index += 1) {
    validateBracketFields(brackets[index], index, errors)
    previousUpper = validateBracketBounds(
      brackets[index],
      index,
      brackets.length,
      previousUpper,
      errors,
    )
  }
}

export function validateCandidate(candidate) {
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, errors: ['Candidate must be a JSON object'] }
  }
  const errors = []
  if (!/^\d{4}\.\d{2}\.\d{2}$/.test(candidate.version ?? '')) {
    errors.push('Candidate version must use YYYY.MM.DD')
  }
  if (!isIsoDate(candidate.effectiveDate)) {
    errors.push('Candidate effectiveDate is invalid')
  }
  if (!isIsoDate(candidate.publishedAt)) {
    errors.push('Candidate publishedAt is invalid')
  }
  if (typeof candidate.changeSummary !== 'string' || !candidate.changeSummary.trim()) {
    errors.push('Candidate changeSummary is required')
  }
  if (
    candidate.previousVersion !== null
    && (typeof candidate.previousVersion !== 'string'
      || !/^\d{4}\.\d{2}\.\d{2}$/.test(candidate.previousVersion))
  ) {
    errors.push('Candidate previousVersion is invalid')
  }

  validateSourceProvenance(candidate, errors)

  const data = candidate.data
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: [...errors, 'Candidate data is required'] }
  }

  validateDecimalFields(data.sss, [
    'minimumSalaryCredit',
    'maximumSalaryCredit',
    'salaryCreditStep',
    'regularSalaryCreditMaximum',
    'regularEmployeeRate',
    'mpfEmployeeRate',
    'mpfStartSalaryCredit',
  ], 'SSS', errors)
  validateDecimalFields(data.gsis, [
    'employeeShareRate',
  ], 'GSIS', errors)
  validateDecimalFields(data.philHealth, [
    'premiumRate',
    'employeeShareRate',
    'minimumMonthlySalary',
    'maximumMonthlySalary',
  ], 'PhilHealth', errors)
  validateDecimalFields(data.pagIbig, [
    'lowIncomeCeiling',
    'lowIncomeEmployeeRate',
    'standardEmployeeRate',
    'maximumMonthlyCompensation',
    'maximumEmployeeShare',
  ], 'Pag-IBIG', errors)
  validateBirBrackets(data.bir?.brackets, errors)

  return { valid: errors.length === 0, errors }
}

function nominalSalaryCredit(row, step) {
  if (row.rangeCompensation.max === null) {
    return Math.ceil(row.rangeCompensation.min / step) * step
  }

  return Math.floor(row.rangeCompensation.max / step) * step
}

export function parseFallbackSssData(rows, year = 2025) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Fallback SSS dataset is empty')
  }

  const step = 500
  const maxRegularShare = Math.max(
    ...rows.map((row) => Number(row.contributions?.employee?.regularSS ?? 0)),
  )
  const firstRegularMaximum = rows.find(
    (row) => Number(row.contributions?.employee?.regularSS ?? 0) === maxRegularShare,
  )
  const firstMpfRowIndex = rows.findIndex(
    (row) => row.contributions?.employee?.mpf !== null,
  )
  if (!firstRegularMaximum || firstMpfRowIndex < 1) {
    throw new Error('Fallback SSS dataset is missing regular or MPF boundaries')
  }

  const minimumSalaryCredit = nominalSalaryCredit(rows[0], step)
  const maximumSalaryCredit = nominalSalaryCredit(rows.at(-1), step)
  const regularSalaryCreditMaximum = nominalSalaryCredit(firstRegularMaximum, step)
  const mpfStartSalaryCredit = nominalSalaryCredit(
    rows[firstMpfRowIndex - 1],
    step,
  )
  const firstMpfRow = rows[firstMpfRowIndex]
  const firstMpfCredit = nominalSalaryCredit(firstMpfRow, step)
  const mpfBase = firstMpfCredit - mpfStartSalaryCredit
  const regularEmployeeRate = maxRegularShare / regularSalaryCreditMaximum
  const mpfEmployeeRate = Number(firstMpfRow.contributions.employee.mpf) / mpfBase

  return {
    effectiveDate: `${year}-01-01`,
    minimumSalaryCredit: String(minimumSalaryCredit),
    maximumSalaryCredit: String(maximumSalaryCredit),
    salaryCreditStep: String(step),
    regularSalaryCreditMaximum: String(regularSalaryCreditMaximum),
    regularEmployeeRate: String(regularEmployeeRate),
    mpfEmployeeRate: String(mpfEmployeeRate),
    mpfStartSalaryCredit: String(mpfStartSalaryCredit),
  }
}

export function parseFallbackPhilHealthData(rows) {
  const latest = Array.isArray(rows)
    ? rows.reduce((selected, row) => {
      const year = Math.max(...(row.year ?? []))
      if (!selected || year > Math.max(...(selected.year ?? []))) {
        return row
      }
      return selected
    }, null)
    : null
  if (!latest) {
    throw new Error('Fallback PhilHealth dataset has no effective rule')
  }

  return {
    effectiveDate: `${Math.max(...latest.year)}-01-01`,
    premiumRate: String(latest.premiumRate / 100),
    employeeShareRate: '0.50',
    minimumMonthlySalary: String(latest.monthlyBasicSalary.min),
    maximumMonthlySalary: String(latest.monthlyBasicSalary.max),
  }
}

export function parseFallbackPagIbigData(rows, year = 2025) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Fallback Pag-IBIG dataset is empty')
  }

  const lowIncome = rows.find((row) => row.rate.employee === 1)
  const standard = rows.find((row) => row.rate.employee === 2)
  if (!lowIncome || !standard) {
    throw new Error('Fallback Pag-IBIG dataset is missing employee rates')
  }

  const maximumMonthlyCompensation = Math.max(
    ...rows.map((row) => Number(row.monthlySalary.max)),
  )
  const standardEmployeeRate = Number(standard.rate.employee) / 100

  return {
    effectiveDate: `${year}-01-01`,
    lowIncomeCeiling: String(lowIncome.monthlySalary.max),
    lowIncomeEmployeeRate: String(Number(lowIncome.rate.employee) / 100),
    standardEmployeeRate: String(standardEmployeeRate),
    maximumMonthlyCompensation: String(maximumMonthlyCompensation),
    maximumEmployeeShare: String(
      maximumMonthlyCompensation * standardEmployeeRate,
    ),
  }
}

function fallbackUrl(provider, commit, datasetPath) {
  return `https://raw.githubusercontent.com/${provider.repository}/${commit}/${datasetPath}`
}

async function resolveFallbackDatasetPaths(provider, commit, fetchImpl) {
  const resolved = {}
  for (const [agency, config] of Object.entries(provider.datasets)) {
    if (config.path) {
      resolved[agency] = { path: config.path, year: null }
      continue
    }

    const response = await fetchImpl(
      `https://api.github.com/repos/${provider.repository}/contents/${config.directory}?ref=${commit}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'mytakehome-ph-data-maintenance',
        },
      },
    )
    if (!response.ok) {
      throw new Error(`Fallback ${agency} directory unavailable (${response.status})`)
    }

    const pattern = new RegExp(config.pattern)
    const matches = (await response.json())
      .map((entry) => {
        const match = pattern.exec(entry.name)
        return match
          ? { path: entry.path, year: Number(match[1]) }
          : null
      })
      .filter(Boolean)
      .sort((left, right) => right.year - left.year)
    if (matches.length === 0) {
      throw new Error(`Fallback ${agency} directory has no matching yearly dataset`)
    }
    resolved[agency] = matches[0]
  }

  return resolved
}

async function fetchJsonSource(url, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) {
    throw new Error(`Fallback source unavailable: ${url} (${response.status})`)
  }

  const text = await response.text()
  return {
    data: JSON.parse(text),
    hash: createHash('sha256').update(text).digest('hex'),
  }
}

export async function fetchFallbackProvider(provider, fetchImpl = fetch) {
  if (
    provider?.repository !== 'jkrmarmol/govph-contributions'
    || provider?.ref !== 'main'
  ) {
    throw new Error('Fallback provider is not an approved repository and branch')
  }

  const commitResponse = await fetchImpl(
    `https://api.github.com/repos/${provider.repository}/commits/${provider.ref}`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'mytakehome-ph-data-maintenance',
      },
    },
  )
  if (!commitResponse.ok) {
    throw new Error(`Fallback provider revision unavailable (${commitResponse.status})`)
  }
  const commitPayload = await commitResponse.json()
  const commit = commitPayload.sha
  if (!/^[a-f0-9]{40}$/.test(commit)) {
    throw new Error('Fallback provider returned an invalid revision')
  }

  const datasetPaths = await resolveFallbackDatasetPaths(
    provider,
    commit,
    fetchImpl,
  )
  const entries = await Promise.all(
    Object.entries(datasetPaths).map(async ([agency, dataset]) => {
      const url = fallbackUrl(provider, commit, dataset.path)
      const source = await fetchJsonSource(url, fetchImpl)
      return [agency, { ...source, url, year: dataset.year }]
    }),
  )
  const sources = Object.fromEntries(entries)

  return {
    data: {
      sss: parseFallbackSssData(sources.sss.data, sources.sss.year),
      philHealth: parseFallbackPhilHealthData(sources.philHealth.data),
      pagIbig: parseFallbackPagIbigData(
        sources.pagIbig.data,
        sources.pagIbig.year,
      ),
    },
    hashes: Object.fromEntries(
      Object.values(sources).map((source) => [
        source.url,
        source.hash,
      ]),
    ),
    urls: Object.fromEntries(
      Object.entries(sources).map(([agency, source]) => [agency, source.url]),
    ),
    revision: commit,
  }
}

export async function inspectOfficialSources(sources, fetchImpl = fetch) {
  const entries = await Promise.all(sources.map(async (source) => {
    try {
      const response = await fetchImpl(source.url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(30000),
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const bytes = new Uint8Array(await response.arrayBuffer())
      const body = new TextDecoder().decode(bytes.slice(0, 4096))
      if (/request rejected|checking your browser|captcha/i.test(body)) {
        throw new Error('official page is bot-protected or blocked')
      }

      return {
        agency: source.agency,
        hash: source.hashable
          ? createHash('sha256').update(bytes).digest('hex')
          : createHash('sha256')
            .update(`${source.agency}:reachable:${source.url}`)
            .digest('hex'),
        url: source.url,
        degraded: source.extractable
          ? null
          : 'official page is monitor-only; structured rules are unavailable',
      }
    } catch (error) {
      return {
        agency: source.agency,
        hash: null,
        url: source.url,
        degraded: error instanceof Error ? error.message : String(error),
      }
    }
  }))

  return {
    hashes: Object.fromEntries(
      entries.filter((entry) => entry.hash).map((entry) => [
        entry.url,
        entry.hash,
      ]),
    ),
    degraded: entries
      .filter((entry) => entry.degraded)
      .map(({ agency, url, degraded }) => ({ agency, url, reason: degraded })),
  }
}

export function buildAutomaticCandidate(current, fallbackProvider) {
  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const datePart = (type) => todayParts.find((part) => part.type === type)?.value
  const today = `${datePart('year')}-${datePart('month')}-${datePart('day')}`
  const parsedData = fallbackProvider.data
  const changedAgencies = ['sss', 'philHealth', 'pagIbig'].filter(
    (agency) => JSON.stringify(current.data[agency]) !== JSON.stringify(parsedData[agency]),
  )

  if (changedAgencies.length === 0) {
    return null
  }

  return {
    ...structuredClone(current),
    version: today.replaceAll('-', '.'),
    publishedAt: today,
    changeSummary: `Updated ${changedAgencies.join(', ')} from pinned structured fallback data after official structured extraction was unavailable.`,
    data: {
      ...current.data,
      ...parsedData,
    },
  }
}

export async function publishCandidateDataset({
  candidate,
  latestPath,
  versionDir,
  fallbackPath,
  changelogDir,
}) {
  const validation = validateCandidate(candidate)
  if (!validation.valid) {
    throw new Error(`Invalid payroll dataset: ${validation.errors.join('; ')}`)
  }

  let current = null
  try {
    current = JSON.parse(await readFile(latestPath, 'utf8'))
  } catch {
    current = null
  }

  const published = {
    ...candidate,
    previousVersion: current?.version ?? null,
  }
  const prettyJson = `${JSON.stringify(published, null, 2)}\n`

  await mkdir(versionDir, { recursive: true })
  await mkdir(path.dirname(fallbackPath), { recursive: true })
  await mkdir(changelogDir, { recursive: true })

  const versionPath = path.join(versionDir, `${published.version}.json`)
  try {
    await stat(versionPath)
    throw new Error(`Dataset version already exists: ${published.version}`)
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error
    }
  }

  const changelogEntry = {
    version: published.version,
    effectiveDate: published.effectiveDate,
    sources: published.sources,
    fallbackSources: published.fallbackSources ?? null,
    changeSummary: published.changeSummary,
    previousVersion: published.previousVersion,
  }

  await writeFile(`${versionPath}.tmp`, prettyJson, 'utf8')
  await writeFile(`${latestPath}.tmp`, prettyJson, 'utf8')
  await writeFile(`${fallbackPath}.tmp`, prettyJson, 'utf8')
  await writeFile(
    path.join(changelogDir, `${published.version}.json`).concat('.tmp'),
    `${JSON.stringify(changelogEntry, null, 2)}\n`,
    'utf8',
  )

  await rename(`${versionPath}.tmp`, versionPath)
  await rename(`${latestPath}.tmp`, latestPath)
  await rename(`${fallbackPath}.tmp`, fallbackPath)
  await rename(
    path.join(changelogDir, `${published.version}.json`).concat('.tmp'),
    path.join(changelogDir, `${published.version}.json`),
  )

  return published
}

export async function downloadSourceHashes(sources, fetchImpl = fetch) {
  const entries = await Promise.all(sources.map(async (source) => {
    if (!isOfficialUrl(source.url)) {
      throw new Error(`Unofficial source URL: ${source.url}`)
    }

    const response = await fetchImpl(source.url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(30000),
    })
    if (!response.ok) {
      throw new Error(`Source unavailable: ${source.url} (${response.status})`)
    }

    const bytes = new Uint8Array(await response.arrayBuffer())
    const hash = createHash('sha256').update(bytes).digest('hex')
    return [source.url, hash]
  }))

  return Object.fromEntries(entries)
}

async function runCli() {
  const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
  const root = path.resolve(scriptDirectory, '..')
  const manifestPath = path.join(scriptDirectory, 'source-manifest.json')
  const sourceStatePath = path.join(scriptDirectory, 'source-state.json')
  const latestPath = path.join(root, 'public', 'data', 'latest.json')
  const versionDir = path.join(root, 'public', 'data', 'versions')
  const fallbackPath = path.join(root, 'src', 'data', 'fallback', 'latest.json')
  const changelogDir = path.join(root, 'public', 'data', 'changelog')

  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const previousState = JSON.parse(await readFile(sourceStatePath, 'utf8'))

  let official
  let fallback
  try {
    official = await inspectOfficialSources(manifest.sources)
  } catch (error) {
    throw new Error(`Official source inspection failed: ${error.message}`)
  }

  try {
    fallback = await fetchFallbackProvider(manifest.fallbackProvider)
  } catch (error) {
    throw new Error(`Structured fallback unavailable: ${error.message}`)
  }

  const nextState = {
    ...official.hashes,
    ...fallback.hashes,
    'fallback-provider-revision': fallback.revision,
  }
  const sourceChanges = detectSourceChanges(previousState.sources ?? {}, nextState)
  const candidate = buildAutomaticCandidate(
    JSON.parse(await readFile(latestPath, 'utf8')),
    fallback,
  )

  for (const source of official.degraded) {
    console.log(
      `::warning title=Official ${source.agency} source degraded::${source.url}: ${source.reason}. Last-known-valid data retained unless validated fallback data is available.`,
    )
  }

  if (!candidate) {
    await writeFile(
      sourceStatePath,
      `${JSON.stringify({
        sources: nextState,
        degradedOfficialSources: official.degraded,
      }, null, 2)}\n`,
      'utf8',
    )
    console.log('No validated payroll rule changes detected.')
    if (sourceChanges.length > 0) {
      console.log(`Source snapshots updated: ${sourceChanges.join(', ')}`)
    }
    return
  }

  candidate.fallbackSources = {
    provider: manifest.fallbackProvider.name,
    repository: manifest.fallbackProvider.repository,
    revision: fallback.revision,
    urls: fallback.urls,
  }
  const monitoredSources = Object.fromEntries(
    manifest.sources.map((source) => [source.agency, source]),
  )
  candidate.sources = {
    bir: { ...candidate.sources.bir, url: monitoredSources.BIR.url },
    sss: { ...candidate.sources.sss, url: monitoredSources.SSS.url },
    gsis: { ...candidate.sources.gsis, url: monitoredSources.GSIS.url },
    philHealth: {
      ...candidate.sources.philHealth,
      url: monitoredSources.PhilHealth.url,
    },
    pagIbig: {
      ...candidate.sources.pagIbig,
      url: monitoredSources['Pag-IBIG'].url,
    },
  }
  candidate.changeSummary = `${candidate.changeSummary} Fallback revision: ${fallback.revision}.`
  candidate.previousVersion = JSON.parse(await readFile(latestPath, 'utf8')).version

  const validation = validateCandidate(candidate)
  if (!validation.valid) {
    throw new Error(`Invalid payroll dataset: ${validation.errors.join('; ')}`)
  }

  const fallbackBackup = await readFile(fallbackPath, 'utf8')
  const candidateJson = `${JSON.stringify(candidate, null, 2)}\n`

  await writeFile(fallbackPath, candidateJson, 'utf8')

  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const testResult = spawnSync(
    npmCommand,
    ['run', 'test:run'],
    { cwd: root, stdio: 'inherit' },
  )
  const buildResult = testResult.status === 0
    ? spawnSync(npmCommand, ['run', 'build'], { cwd: root, stdio: 'inherit' })
    : null

  if (testResult.status !== 0 || buildResult?.status !== 0) {
    await writeFile(fallbackPath, fallbackBackup, 'utf8')
    throw new Error('Candidate failed regression tests or production build')
  }

  try {
    await writeFile(fallbackPath, fallbackBackup, 'utf8')
    const published = await publishCandidateDataset({
      candidate,
      latestPath,
      versionDir,
      fallbackPath,
      changelogDir,
    })

    await writeFile(
      sourceStatePath,
      `${JSON.stringify({
        sources: nextState,
        degradedOfficialSources: official.degraded,
      }, null, 2)}\n`,
      'utf8',
    )
    console.log(`Published payroll dataset ${published.version}.`)
  } catch (error) {
    await writeFile(fallbackPath, fallbackBackup, 'utf8')
    throw error
  }
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  try {
    await runCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
