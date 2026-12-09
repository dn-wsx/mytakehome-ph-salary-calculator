import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import { calculateSalary } from './salary'

describe('salary calculation pipeline', () => {
  it('calculates gross-only take-home pay', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    expect(result.taxableGrossIncome.toFixed(2)).toBe('50000.00')
    expect(result.sss.toFixed(2)).toBe('1750.00')
    expect(result.philHealth.toFixed(2)).toBe('1250.00')
    expect(result.pagIbig.toFixed(2)).toBe('200.00')
    expect(result.withholdingTax.toFixed(2)).toBe('5208.33')
    expect(result.netPay.toFixed(2)).toBe('41591.67')
  })

  it('includes taxable and non-taxable allowances once', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [{ id: '1', amount: '3000' }],
        nonTaxableAllowances: [{ id: '2', amount: '2000' }],
      },
      fallbackData,
    )

    expect(result.taxableAllowances.toFixed(2)).toBe('3000.00')
    expect(result.nonTaxableAllowances.toFixed(2)).toBe('2000.00')
    expect(result.taxableGrossIncome.toFixed(2)).toBe('53000.00')
    expect(result.totalCompensation.toFixed(2)).toBe('55000.00')
    expect(result.netPay.toFixed(2)).toBe('45916.67')
  })

  it('uses gross salary alone for zero allowance entries', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '25000',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    expect(result.totalCompensation.toFixed(2)).toBe('25000.00')
  })

  it('uses GSIS instead of SSS for government employees', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        employmentType: 'government',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    expect(result.sss.toFixed(2)).toBe('0.00')
    expect(result.gsis.toFixed(2)).toBe('4500.00')
    expect(result.mandatoryContributionLabel).toBe('GSIS employee share')
    expect(result.netPay.toFixed(2)).toBe('38841.67')
  })

  it('rejects a negative gross salary', () => {
    expect(() => calculateSalary(
      {
        grossMonthlySalary: '-1',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )).toThrow('Gross monthly salary')
  })

  it('rejects negative allowance values', () => {
    expect(() => calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [{ id: '1', amount: '-300' }],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )).toThrow('allowance')
  })
})
