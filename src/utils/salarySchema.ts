import { z } from 'zod'

const allowanceSchema = z.object({
  id: z.string(),
  amount: z.string(),
})

export const salaryFormSchema = z.object({
  grossMonthlySalary: z.string(),
  employmentType: z.enum(['private', 'government']),
  taxableAllowances: z.array(allowanceSchema),
  nonTaxableAllowances: z.array(allowanceSchema),
}).superRefine((value, context) => {
  const gross = value.grossMonthlySalary.trim()
  if (!gross) {
    context.addIssue({
      code: 'custom',
      message: 'Gross monthly salary is required',
      path: ['grossMonthlySalary'],
    })
  } else if (!/^\d+(?:\.\d{0,2})?$/.test(gross) || Number(gross) < 0) {
    context.addIssue({
      code: 'custom',
      message: 'Enter a valid non-negative peso amount',
      path: ['grossMonthlySalary'],
    })
  }

  for (const [category, allowances] of [
    ['taxableAllowances', value.taxableAllowances],
    ['nonTaxableAllowances', value.nonTaxableAllowances],
  ] as const) {
    allowances.forEach((allowance, index) => {
      const amount = allowance.amount.trim()
      if (amount && (!/^\d+(?:\.\d{0,2})?$/.test(amount) || Number(amount) < 0)) {
        context.addIssue({
          code: 'custom',
          message: 'Enter a valid non-negative peso amount',
          path: [category, index, 'amount'],
        })
      }
    })
  }
})

export type SalaryFormValues = z.infer<typeof salaryFormSchema>
