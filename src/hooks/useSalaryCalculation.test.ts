import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import type { SalaryFormValues } from '@/utils/salarySchema'
import { useSalaryCalculation } from './useSalaryCalculation'

function validValues(gross: string): SalaryFormValues {
  return {
    grossMonthlySalary: gross,
    employmentType: 'private',
    taxableAllowances: [],
    nonTaxableAllowances: [],
  }
}

describe('useSalaryCalculation', () => {
  it('updates the calculation when gross salary changes', () => {
    const { result, rerender } = renderHook(
      ({ gross }) => useSalaryCalculation(validValues(gross), fallbackData),
      { initialProps: { gross: '50000' } },
    )

    const initialNet = result.current.result?.netPay.toFixed(2)
    rerender({ gross: '60000' })

    expect(result.current.result?.netPay.toFixed(2)).not.toBe(initialNet)
  })

  it('returns no stale result for invalid input', () => {
    const { result } = renderHook(() =>
      useSalaryCalculation(validValues('-1'), fallbackData),
    )

    expect(result.current.result).toBeNull()
    expect(result.current.error).toContain('negative')
  })

  it('returns no result while the gross salary is empty', () => {
    const { result } = renderHook(() =>
      useSalaryCalculation(validValues(''), fallbackData),
    )

    expect(result.current.result).toBeNull()
  })
})
