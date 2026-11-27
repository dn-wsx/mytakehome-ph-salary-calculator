import { describe, expect, it } from 'vitest'
import sourceManifest from '../../scripts/source-manifest.json'
import { isOfficialSourceUrl } from './officialSources'

describe('official government source allowlist', () => {
  it('contains only official Philippine agency domains', () => {
    for (const source of sourceManifest.sources) {
      expect(isOfficialSourceUrl(source.url)).toBe(true)
    }
  })

  it('rejects unofficial third-party calculator domains', () => {
    expect(isOfficialSourceUrl('https://example-salary-calculator.example.com/data.json')).toBe(false)
  })

  it('rejects lookalike agency domains', () => {
    expect(isOfficialSourceUrl('https://www.sss.gov.ph.example.com/table.jpg')).toBe(false)
  })
})
