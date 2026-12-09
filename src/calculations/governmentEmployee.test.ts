import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import { calculateGsisEmployeeShare } from './contributions'

describe('Government employee GSIS share', () => {
  it('calculates nine percent of taxable gross income', () => {
    expect(
      calculateGsisEmployeeShare('50000', fallbackData.data.gsis).toFixed(2),
    ).toBe('4500.00')
  })

  it('uses zero for a zero taxable gross income', () => {
    expect(
      calculateGsisEmployeeShare('0', fallbackData.data.gsis).toFixed(2),
    ).toBe('0.00')
  })
})
