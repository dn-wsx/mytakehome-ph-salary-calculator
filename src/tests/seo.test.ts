import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('SEO document metadata', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')

  it('includes the MyTakeHome PH title and description', () => {
    expect(html).toContain('<title>MyTakeHome PH - Philippine Salary &amp; Take Home Pay Calculator</title>')
    expect(html).toContain('Free Philippine salary calculator')
  })

  it('includes Open Graph and Twitter card tags', () => {
    expect(html).toContain('property="og:title"')
    expect(html).toContain('property="og:description"')
    expect(html).toContain('name="twitter:card"')
  })

  it('includes a canonical GitHub Pages URL', () => {
    expect(html).toContain('https://dn-wsx.github.io/mytakehome-ph-salary-calculator/')
  })

  it('includes an explicit browser-tab favicon', () => {
    expect(html).toContain('rel="icon"')
    expect(html).toContain('/favicon.svg')
  })
})
