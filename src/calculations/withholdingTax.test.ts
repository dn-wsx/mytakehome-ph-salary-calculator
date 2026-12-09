import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import { calculateWithholdingTax } from './withholdingTax'

describe('BIR monthly withholding tax', () => {
  it('returns zero in the tax-exempt bracket', () => {
    expect(calculateWithholdingTax('20833.33', fallbackData.data.bir).toFixed(2)).toBe('0.00')
  })

  it('applies 15 percent above 20,833.33 pesos', () => {
    expect(calculateWithholdingTax('33333.33', fallbackData.data.bir).toFixed(2)).toBe('1875.00')
  })

  it('applies the second fixed amount and 20 percent excess', () => {
    expect(calculateWithholdingTax('66666.67', fallbackData.data.bir).toFixed(2)).toBe('8541.67')
  })

  it('applies 25 percent in the third taxable bracket', () => {
    expect(calculateWithholdingTax('100000', fallbackData.data.bir).toFixed(2)).toBe('16875.00')
  })

  it('applies the 30 percent bracket at 166,666.67 pesos', () => {
    expect(calculateWithholdingTax('166666.67', fallbackData.data.bir).toFixed(2)).toBe('33541.67')
  })

  it('applies the highest bracket at 666,666.67 pesos and above', () => {
    expect(calculateWithholdingTax('700000', fallbackData.data.bir).toFixed(2)).toBe('195208.34')
  })

  it('handles large taxable gross income', () => {
    expect(calculateWithholdingTax('1000000', fallbackData.data.bir).toFixed(2)).toBe('300208.34')
  })
})
