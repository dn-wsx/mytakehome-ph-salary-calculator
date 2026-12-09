import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import {
  calculatePagIbigEmployeeShare,
  calculatePhilHealthEmployeeShare,
  calculateSssEmployeeShare,
} from './contributions'
import { calculateSalary } from './salary'
import { calculateWithholdingTax } from './withholdingTax'

describe('initial official-source fixture regressions', () => {
  it('matches official SSS employee-share boundary fixtures', () => {
    expect(calculateSssEmployeeShare('5250', fallbackData.data.sss).toFixed(2)).toBe('275.00')
    expect(calculateSssEmployeeShare('20000', fallbackData.data.sss).toFixed(2)).toBe('1000.00')
    expect(calculateSssEmployeeShare('40000', fallbackData.data.sss).toFixed(2)).toBe('1750.00')
  })

  it('matches PhilHealth floor, midpoint, and ceiling fixtures', () => {
    expect(calculatePhilHealthEmployeeShare('8000', fallbackData.data.philHealth).toFixed(2)).toBe('250.00')
    expect(calculatePhilHealthEmployeeShare('50000', fallbackData.data.philHealth).toFixed(2)).toBe('1250.00')
    expect(calculatePhilHealthEmployeeShare('150000', fallbackData.data.philHealth).toFixed(2)).toBe('2500.00')
  })

  it('matches Pag-IBIG low-income, standard, and ceiling fixtures', () => {
    expect(calculatePagIbigEmployeeShare('1000', fallbackData.data.pagIbig).toFixed(2)).toBe('10.00')
    expect(calculatePagIbigEmployeeShare('3000', fallbackData.data.pagIbig).toFixed(2)).toBe('60.00')
    expect(calculatePagIbigEmployeeShare('10000', fallbackData.data.pagIbig).toFixed(2)).toBe('200.00')
  })

  it('matches BIR monthly withholding bracket fixtures', () => {
    expect(calculateWithholdingTax('20833.33', fallbackData.data.bir).toFixed(2)).toBe('0.00')
    expect(calculateWithholdingTax('33333.33', fallbackData.data.bir).toFixed(2)).toBe('1875.00')
    expect(calculateWithholdingTax('66666.67', fallbackData.data.bir).toFixed(2)).toBe('8541.67')
    expect(calculateWithholdingTax('100000', fallbackData.data.bir).toFixed(2)).toBe('16875.00')
  })

  it('matches a representative 50,000-peso gross salary result', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    expect(result.netPay.toFixed(2)).toBe('41591.67')
  })
})
