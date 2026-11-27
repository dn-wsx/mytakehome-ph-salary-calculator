import { describe, expect, it } from 'vitest'
import { salaryFormSchema } from '@/utils/salarySchema'

describe('salary form schema', () => {
  it('requires a gross monthly salary', () => {
    const result = salaryFormSchema.safeParse({
      grossMonthlySalary: '',
      employmentType: 'private',
      taxableAllowances: [],
      nonTaxableAllowances: [],
    })

    expect(result.success).toBe(false)
  })

  it('rejects a negative gross monthly salary', () => {
    const result = salaryFormSchema.safeParse({
      grossMonthlySalary: '-100',
      employmentType: 'private',
      taxableAllowances: [],
      nonTaxableAllowances: [],
    })

    expect(result.success).toBe(false)
  })

  it('accepts positive peso decimal values', () => {
    const result = salaryFormSchema.safeParse({
      grossMonthlySalary: '50000.25',
      employmentType: 'private',
      taxableAllowances: [],
      nonTaxableAllowances: [],
    })

    expect(result.success).toBe(true)
  })
})
