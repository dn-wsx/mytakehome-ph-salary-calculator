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

  let nextState
  try {
    nextState = await downloadSourceHashes(manifest.sources)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    return
  }

  const changes = detectSourceChanges(previousState.sources ?? {}, nextState)
  if (changes.length === 0) {
    console.log('No official source changes detected.')
    return
  }

  const candidatePath = process.env.PAYROLL_DATA_CANDIDATE
  if (!candidatePath) {
    console.log(`Official source changes detected: ${changes.join(', ')}`)
    console.log('No validated candidate dataset was provided; production data unchanged.')
    return
  }

  const candidate = JSON.parse(await readFile(path.resolve(candidatePath), 'utf8'))
  const validation = validateCandidate(candidate)
  if (!validation.valid) {
    throw new Error(`Invalid payroll dataset: ${validation.errors.join('; ')}`)
  }

  const fallbackBackup = await readFile(fallbackPath, 'utf8')
  const latestBackup = await readFile(latestPath, 'utf8')
  const candidateJson = `${JSON.stringify(candidate, null, 2)}\n`

  await writeFile(fallbackPath, candidateJson, 'utf8')
  await writeFile(latestPath, candidateJson, 'utf8')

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
    await writeFile(latestPath, latestBackup, 'utf8')
    throw new Error('Candidate failed regression tests or production build')
  }

  try {
    const published = await publishCandidateDataset({
      candidate,
      latestPath,
      versionDir,
      fallbackPath,
      changelogDir,
    })

    await writeFile(
      sourceStatePath,
      `${JSON.stringify({ sources: nextState }, null, 2)}\n`,
      'utf8',
    )
    console.log(`Published payroll dataset ${published.version}.`)
  } catch (error) {
    await writeFile(fallbackPath, fallbackBackup, 'utf8')
    await writeFile(latestPath, latestBackup, 'utf8')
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
