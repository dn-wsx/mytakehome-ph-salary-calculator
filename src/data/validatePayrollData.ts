import { z } from 'zod'
import Decimal from 'decimal.js'
import type { PayrollDataset } from '@/types/payroll'

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const timestamp = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(timestamp)
}

const decimalString = z.string().refine((value) => {
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) {
    return false
  }

  const decimal = new Decimal(value)
  return decimal.isFinite()
}, 'Must be a finite decimal string')

const nonNegativeDecimal = decimalString.refine(
  (value) => new Decimal(value).gte(0),
  'Must not be negative',
)

const isoDate = z.string().refine(isIsoDate, 'Must be a valid ISO date')

const sourceSchema = z.object({
  agency: z.enum(['BIR', 'SSS', 'GSIS', 'PhilHealth', 'Pag-IBIG']),
  name: z.string().min(1),
  url: z.url(),
  effectiveDate: isoDate,
})

const birBracketSchema = z.object({
  lowerInclusive: nonNegativeDecimal,
  upperExclusive: nonNegativeDecimal.nullable(),
  fixedTax: nonNegativeDecimal,
  excessOver: nonNegativeDecimal,
  excessRate: decimalString.refine(
    (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
    'Must be between zero and one',
  ),
})

interface DatasetRelationshipIssue {
  readonly message: string
  readonly path: (string | number)[]
}

interface RelationshipBracket {
  readonly lowerInclusive: string
  readonly upperExclusive: string | null
}

interface RelationshipDataset {
  readonly data: {
    readonly sss: {
      readonly minimumSalaryCredit: string
      readonly maximumSalaryCredit: string
    }
    readonly philHealth: {
      readonly minimumMonthlySalary: string
      readonly maximumMonthlySalary: string
    }
    readonly bir: {
      readonly brackets: readonly RelationshipBracket[]
    }
  }
}

function validateWithholdingBrackets(
  brackets: readonly RelationshipBracket[],
): DatasetRelationshipIssue[] {
  const issues: DatasetRelationshipIssue[] = []

  brackets.forEach((bracket, index) => {
    const lower = new Decimal(bracket.lowerInclusive)
    if (index === 0 && !lower.isZero()) {
      issues.push({
        message: 'The first withholding bracket must start at zero',
        path: ['data', 'bir', 'brackets', index, 'lowerInclusive'],
      })
    }

    if (bracket.upperExclusive === null) {
      if (index !== brackets.length - 1) {
        issues.push({
          message: 'Only the final withholding bracket may have no upper bound',
          path: ['data', 'bir', 'brackets', index, 'upperExclusive'],
        })
      }
      return
    }

    const upper = new Decimal(bracket.upperExclusive)
    if (upper.lte(lower)) {
      issues.push({
        message: 'Bracket upper bound must be above its lower bound',
        path: ['data', 'bir', 'brackets', index, 'upperExclusive'],
      })
    }

    if (index > 0) {
      const previousUpper = brackets[index - 1].upperExclusive
      if (previousUpper === null || !lower.eq(previousUpper)) {
        issues.push({
          message: 'Withholding brackets must be contiguous',
          path: ['data', 'bir', 'brackets', index, 'lowerInclusive'],
        })
      }
    }
  })

  return issues
}

function validateDatasetRelationships(
  dataset: RelationshipDataset,
): DatasetRelationshipIssue[] {
  const issues: DatasetRelationshipIssue[] = []
  const sss = dataset.data.sss
  if (new Decimal(sss.minimumSalaryCredit).gte(new Decimal(sss.maximumSalaryCredit))) {
    issues.push({
      message: 'SSS minimum salary credit must be below the maximum',
      path: ['data', 'sss', 'minimumSalaryCredit'],
    })
  }

  const philHealth = dataset.data.philHealth
  if (
    new Decimal(philHealth.minimumMonthlySalary).gte(
      new Decimal(philHealth.maximumMonthlySalary),
    )
  ) {
    issues.push({
      message: 'PhilHealth minimum salary must be below the maximum',
      path: ['data', 'philHealth', 'minimumMonthlySalary'],
    })
  }

  issues.push(...validateWithholdingBrackets(dataset.data.bir.brackets))
  return issues
}

const payrollDatasetSchema = z.object({
  version: z.string().regex(/^\d{4}\.\d{2}\.\d{2}$/, 'Must use YYYY.MM.DD'),
  effectiveDate: isoDate,
  publishedAt: isoDate,
  sources: z.object({
    bir: sourceSchema,
    sss: sourceSchema,
    gsis: sourceSchema,
    philHealth: sourceSchema,
    pagIbig: sourceSchema,
  }),
  changeSummary: z.string().min(1),
  previousVersion: z.string().regex(/^\d{4}\.\d{2}\.\d{2}$/).nullable(),
  fallbackSources: z.object({
    provider: z.string().min(1),
    repository: z.string().min(1),
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    urls: z.object({
      sss: z.url(),
      philHealth: z.url(),
      pagIbig: z.url(),
    }),
  }).optional(),
  data: z.object({
    bir: z.object({
      effectiveDate: isoDate,
      withholdingTaxType: z.literal('monthly'),
      brackets: z.array(birBracketSchema).min(1),
    }),
    sss: z.object({
      effectiveDate: isoDate,
      minimumSalaryCredit: nonNegativeDecimal,
      maximumSalaryCredit: nonNegativeDecimal,
      salaryCreditStep: nonNegativeDecimal,
      regularSalaryCreditMaximum: nonNegativeDecimal,
      regularEmployeeRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      mpfEmployeeRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      mpfStartSalaryCredit: nonNegativeDecimal,
    }),
    gsis: z.object({
      effectiveDate: isoDate,
      employeeShareRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
    }),
    philHealth: z.object({
      effectiveDate: isoDate,
      premiumRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      employeeShareRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      minimumMonthlySalary: nonNegativeDecimal,
      maximumMonthlySalary: nonNegativeDecimal,
    }),
    pagIbig: z.object({
      effectiveDate: isoDate,
      lowIncomeCeiling: nonNegativeDecimal,
      lowIncomeEmployeeRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      standardEmployeeRate: decimalString.refine(
        (value) => new Decimal(value).gte(0) && new Decimal(value).lte(1),
      ),
      maximumMonthlyCompensation: nonNegativeDecimal,
      maximumEmployeeShare: nonNegativeDecimal,
    }),
  }),
}).superRefine((dataset, context) => {
  for (const issue of validateDatasetRelationships(dataset)) {
    context.addIssue({
      code: 'custom',
      message: issue.message,
      path: issue.path,
    })
  }
})

export type PayrollValidationResult =
  | { success: true; data: PayrollDataset }
  | { success: false; errors: string[] }

export function validatePayrollDataset(input: unknown): PayrollValidationResult {
  const result = payrollDatasetSchema.safeParse(input)
  if (result.success) {
    return { success: true, data: result.data as PayrollDataset }
  }

  return {
    success: false,
    errors: result.error.issues.map((issue) => issue.message),
  }
}
