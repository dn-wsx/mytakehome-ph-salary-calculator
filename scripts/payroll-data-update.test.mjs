import { describe, expect, it } from 'vitest'
import {
  detectSourceChanges,
  downloadSourceHashes,
  publishCandidateDataset,
} from './payroll-data-update.mjs'
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

describe('payroll source change detection', () => {
  it('reports no changes when source hashes are unchanged', () => {
    const previous = {
      'https://www.sss.gov.ph/sss-contribution-table/': 'hash-a',
    }
    const next = {
      'https://www.sss.gov.ph/sss-contribution-table/': 'hash-a',
    }

    expect(detectSourceChanges(previous, next)).toEqual([])
  })

  describe('payroll update fail-safe behavior', () => {
    it('throws without changing files when an official source is unavailable', async () => {
      await expect(downloadSourceHashes(
        [{ url: 'https://www.sss.gov.ph/sss-contribution-table/' }],
        async () => ({ ok: false, status: 503 }),
      )).rejects.toThrow('Source unavailable')
    })

    it('rejects an invalid candidate without replacing the latest or fallback dataset', async () => {
      const root = await mkdtemp(path.join(tmpdir(), 'mytakehome-data-update-'))
      const latestPath = path.join(root, 'latest.json')
      const fallbackPath = path.join(root, 'fallback.json')
      const versionDir = path.join(root, 'versions')
      const changelogDir = path.join(root, 'changelog')

      await writeFile(latestPath, '{"version":"current"}\n', 'utf8')
      await writeFile(fallbackPath, '{"version":"current"}\n', 'utf8')

      await expect(publishCandidateDataset({
        candidate: { version: 'invalid' },
        latestPath,
        versionDir,
        fallbackPath,
        changelogDir,
      })).rejects.toThrow('Invalid payroll dataset')

      expect(await readFile(latestPath, 'utf8')).toBe('{"version":"current"}\n')
      expect(await readFile(fallbackPath, 'utf8')).toBe('{"version":"current"}\n')
      await rm(root, { recursive: true })
    })
  })

  describe('payroll candidate publication', () => {
    it('preserves historical versions and updates latest and fallback data', async () => {
      const root = await mkdtemp(path.join(tmpdir(), 'mytakehome-data-publish-'))
      const latestPath = path.join(root, 'latest.json')
      const fallbackPath = path.join(root, 'fallback.json')
      const versionDir = path.join(root, 'versions')
      const changelogDir = path.join(root, 'changelog')

      const currentFallbackPath = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        '../src/data/fallback/latest.json',
      )
      const current = JSON.parse(await readFile(currentFallbackPath, 'utf8'))
      await mkdir(versionDir, { recursive: true })
      await mkdir(changelogDir, { recursive: true })
      await writeFile(latestPath, `${JSON.stringify(current, null, 2)}\n`, 'utf8')
      await writeFile(
        path.join(versionDir, `${current.version}.json`),
        `${JSON.stringify(current, null, 2)}\n`,
        'utf8',
      )

      const candidate = {
        ...JSON.parse(JSON.stringify(current)),
        version: '2026.11.28',
        effectiveDate: '2026-11-28',
        publishedAt: '2026-11-28',
        changeSummary: 'Tested candidate payroll update.',
      }

      await publishCandidateDataset({
        candidate,
        latestPath,
        versionDir,
        fallbackPath,
        changelogDir,
      })

      const publishedLatest = JSON.parse(await readFile(latestPath, 'utf8'))
      const publishedFallback = JSON.parse(await readFile(fallbackPath, 'utf8'))
      expect(publishedLatest.version).toBe('2026.11.28')
      expect(publishedLatest.previousVersion).toBe(current.version)
      expect(publishedFallback.version).toBe('2026.11.28')
      expect(JSON.parse(await readFile(
        path.join(versionDir, `${current.version}.json`),
        'utf8',
      ))).toMatchObject({ version: current.version })
      await rm(root, { recursive: true })
    })
  })

  it('reports the source whose hash changed', () => {
    const previous = {
      'https://www.sss.gov.ph/sss-contribution-table/': 'hash-a',
    }
    const next = {
      'https://www.sss.gov.ph/sss-contribution-table/': 'hash-b',
    }

    expect(detectSourceChanges(previous, next)).toEqual([
      'https://www.sss.gov.ph/sss-contribution-table/',
    ])
  })
})
