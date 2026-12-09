import { fallbackDataset } from '@/data/fallbackData'
import type { PayrollDataset } from '@/types/payroll'

export const payrollFixture: PayrollDataset = {
  ...structuredClone(fallbackDataset),
  version: 'test.fixture',
  publishedAt: '2026-12-10',
  data: {
    bir: {
      effectiveDate: '2023-01-01',
      withholdingTaxType: 'monthly',
      brackets: [
        {
          lowerInclusive: '0',
          upperExclusive: '20833.33',
          fixedTax: '0',
          excessOver: '0',
          excessRate: '0',
        },
        {
          lowerInclusive: '20833.33',
          upperExclusive: '33333.33',
          fixedTax: '0',
          excessOver: '20833.33',
          excessRate: '0.15',
        },
        {
          lowerInclusive: '33333.33',
          upperExclusive: '66666.67',
          fixedTax: '1875',
          excessOver: '33333.33',
          excessRate: '0.20',
        },
        {
          lowerInclusive: '66666.67',
          upperExclusive: '166666.67',
          fixedTax: '8541.67',
          excessOver: '66666.67',
          excessRate: '0.25',
        },
        {
          lowerInclusive: '166666.67',
          upperExclusive: '666666.67',
          fixedTax: '33541.67',
          excessOver: '166666.67',
          excessRate: '0.30',
        },
        {
          lowerInclusive: '666666.67',
          upperExclusive: null,
          fixedTax: '183541.67',
          excessOver: '666666.67',
          excessRate: '0.35',
        },
      ],
    },
    sss: {
      effectiveDate: '2025-01-01',
      minimumSalaryCredit: '5000',
      maximumSalaryCredit: '35000',
      salaryCreditStep: '500',
      regularSalaryCreditMaximum: '20000',
      regularEmployeeRate: '0.05',
      mpfEmployeeRate: '0.05',
      mpfStartSalaryCredit: '20000',
    },
    gsis: {
      effectiveDate: '2026-01-01',
      employeeShareRate: '0.09',
    },
    philHealth: {
      effectiveDate: '2025-01-01',
      premiumRate: '0.05',
      employeeShareRate: '0.50',
      minimumMonthlySalary: '10000',
      maximumMonthlySalary: '100000',
    },
    pagIbig: {
      effectiveDate: '2025-01-01',
      lowIncomeCeiling: '1500',
      lowIncomeEmployeeRate: '0.01',
      standardEmployeeRate: '0.02',
      maximumMonthlyCompensation: '10000',
      maximumEmployeeShare: '200',
    },
  },
}
