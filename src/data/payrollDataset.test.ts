import { describe, expect, it } from 'vitest'
import { fallbackDataset as fallbackData } from './fallbackData'
import { validatePayrollDataset } from './validatePayrollData'

function cloneFallback(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(fallbackData)) as Record<string, unknown>
}

function getData(dataset: Record<string, unknown>): Record<string, unknown> {
  return dataset.data as Record<string, unknown>
}

describe('payroll dataset validation', () => {
  it('accepts the bundled fallback dataset', () => {
    expect(validatePayrollDataset(fallbackData).success).toBe(true)
  })

  it('rejects missing source provenance', () => {
    const dataset = cloneFallback()
    const sources = dataset.sources as Record<string, Record<string, unknown>>
    delete sources.sss.url

    expect(validatePayrollDataset(dataset).success).toBe(false)
  })

  it('rejects invalid effective dates', () => {
    const dataset = cloneFallback()
    dataset.effectiveDate = 'not-a-date'

    expect(validatePayrollDataset(dataset).success).toBe(false)
  })

  it('rejects negative contribution rates', () => {
    const dataset = cloneFallback()
    const data = getData(dataset)
    const sss = data.sss as Record<string, unknown>
    sss.regularEmployeeRate = '-0.05'

    expect(validatePayrollDataset(dataset).success).toBe(false)
  })

  it('rejects out-of-order withholding brackets', () => {
    const dataset = cloneFallback()
    const data = getData(dataset)
    const bir = data.bir as Record<string, unknown>
    const brackets = bir.brackets as Array<Record<string, unknown>>
    brackets.reverse()

    expect(validatePayrollDataset(dataset).success).toBe(false)
  })

  it('rejects missing version metadata', () => {
    const dataset = cloneFallback()
    delete dataset.version

    expect(validatePayrollDataset(dataset).success).toBe(false)
  })
})
