import { describe, expect, it } from 'vitest'
import { formatCurrencyInput, normalizeCurrencyInput } from './currencyInput'

describe('currency input formatting', () => {
  it('adds thousands separators to integer input', () => {
    expect(formatCurrencyInput('50000')).toBe('50,000')
  })

  it('preserves cents while formatting', () => {
    expect(formatCurrencyInput('1234567.89')).toBe('1,234,567.89')
  })

  it('normalizes pasted formatted input for calculation', () => {
    expect(normalizeCurrencyInput('₱ 1,234,567.89')).toBe('1234567.89')
  })

  it('keeps a trailing decimal point during editing', () => {
    expect(formatCurrencyInput('1234.')).toBe('1,234.')
  })

  it('retains a negative sign for validation', () => {
    expect(formatCurrencyInput('-1234.50')).toBe('-1,234.50')
    expect(normalizeCurrencyInput('-1,234.50')).toBe('-1234.50')
  })
})
