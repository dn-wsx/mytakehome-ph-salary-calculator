import { useMemo } from 'react'
import type { SalaryCalculationResult } from '@/calculations/salary'
import { calculateSalary } from '@/calculations/salary'
import type { PayrollDataset } from '@/types/payroll'
import type { SalaryFormValues } from '@/utils/salarySchema'
import { salaryFormSchema } from '@/utils/salarySchema'

interface SalaryCalculationState {
  result: SalaryCalculationResult | null
  error: string | null
}

export function useSalaryCalculation(
  values: SalaryFormValues,
  dataset: PayrollDataset,
): SalaryCalculationState {
  return useMemo(() => {
    const validation = salaryFormSchema.safeParse(values)
    if (!validation.success) {
      const grossIssue = validation.error.issues.find((issue) =>
        issue.path.includes('grossMonthlySalary'),
      )

      return {
        result: null,
        error: grossIssue?.message ?? 'Enter valid salary information',
      }
    }

    try {
      return {
        result: calculateSalary(validation.data, dataset),
        error: null,
      }
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : 'Unable to calculate salary',
      }
    }
  }, [values, dataset])
}
