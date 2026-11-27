const officialHostnames = new Set([
  'bir.gov.ph',
  'sss.gov.ph',
  'gsis.gov.ph',
  'philhealth.gov.ph',
  'pagibigfund.gov.ph',
])

function belongsToOfficialDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`)
}

export function isOfficialSourceUrl(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') {
      return false
    }

    return Array.from(officialHostnames).some((domain) =>
      belongsToOfficialDomain(url.hostname.toLowerCase(), domain),
    )
  } catch {
    return false
  }
}
