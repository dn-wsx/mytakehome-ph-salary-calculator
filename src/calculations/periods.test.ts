import { describe, expect, it } from 'vitest'
import { calculatePeriods } from './periods'

describe('salary period conversions', () => {
  it('returns monthly values unchanged', () => {
    const periods = calculatePeriods('50000', '41341.67')

    expect(periods.monthly.gross.toFixed(2)).toBe('50000.00')
    expect(periods.monthly.net.toFixed(2)).toBe('41341.67')
  })

  it('divides monthly values by two for semi-monthly results', () => {
    const periods = calculatePeriods('50000', '41341.67')

    expect(periods.semiMonthly.gross.toFixed(2)).toBe('25000.00')
    expect(periods.semiMonthly.net.toFixed(2)).toBe('20670.84')
  })

  it('uses 22 working days for daily results', () => {
    const periods = calculatePeriods('50000', '41341.67')

    expect(periods.daily.gross.toFixed(2)).toBe('2272.73')
    expect(periods.daily.net.toFixed(2)).toBe('1879.17')
  })

  it('uses 8 hours per day for hourly results', () => {
    const periods = calculatePeriods('50000', '41341.67')

    expect(periods.hourly.gross.toFixed(2)).toBe('284.09')
    expect(periods.hourly.net.toFixed(2)).toBe('234.90')
  })
})
