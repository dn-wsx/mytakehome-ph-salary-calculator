import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('search discovery files', () => {
  it('publishes a sitemap with the canonical calculator URL', () => {
    const sitemap = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf8')
    expect(sitemap).toContain('https://dn-wsx.github.io/mytakehome-ph-salary-calculator/')
  })

  it('allows crawling and references the sitemap', () => {
    const robots = readFileSync(resolve(process.cwd(), 'public/robots.txt'), 'utf8')
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Sitemap:')
  })
})
