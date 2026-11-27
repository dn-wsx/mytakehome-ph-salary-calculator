import Decimal from 'decimal.js'
import type { PayrollDataset } from '@/types/payroll'
import type { SalaryInput } from '@/types/salary'
import {
  addMoney,
  roundToCent,
  sumMoney,
  toDecimal,
} from '@/utils/decimal'
import {
  calculateGsisEmployeeShare,
  calculatePagIbigEmployeeShare,
  calculatePhilHealthEmployeeShare,
  calculateSssEmployeeShare,
} from './contributions'
import { calculateWithholdingTax } from './withholdingTax'

export interface SalaryCalculationResult {
  grossMonthlySalary: Decimal
  taxableAllowances: Decimal
  nonTaxableAllowances: Decimal
  taxableGrossIncome: Decimal
  totalCompensation: Decimal
  sss: Decimal
  gsis: Decimal
  philHealth: Decimal
  pagIbig: Decimal
  withholdingTax: Decimal
  totalDeductions: Decimal
  netPay: Decimal
  employmentType: 'private' | 'government'
  mandatoryContributionLabel: 'SSS employee share' | 'GSIS employee share'
  mandatoryContribution: Decimal
  activeDataset: PayrollDataset
}

function parseGrossSalary(value: string): Decimal {
  const trimmed = value.trim()
  if (!trimmed) {
    throw new Error('Gross monthly salary is required')
  }

  const salary = toDecimal(trimmed)
  if (salary.lt(0)) {
    throw new Error('Gross monthly salary cannot be negative')
  }

  return roundToCent(salary)
}

function sumAllowances(
  allowances: SalaryInput['taxableAllowances'],
): Decimal {
  const amounts = allowances.map((allowance) => {
    const trimmed = allowance.amount.trim()
    if (!trimmed) {
      return '0'
    }

    const amount = toDecimal(trimmed)
    if (amount.lt(0)) {
      throw new Error('allowance amount cannot be negative')
    }

    return amount
  })

  return sumMoney(amounts)
}

export function calculateSalary(
  input: SalaryInput,
  dataset: PayrollDataset,
): SalaryCalculationResult {
  const grossMonthlySalary = parseGrossSalary(input.grossMonthlySalary)
  const employmentType = input.employmentType ?? 'private'
  const taxableAllowances = sumAllowances(input.taxableAllowances)
  const nonTaxableAllowances = sumAllowances(input.nonTaxableAllowances)
  const taxableGrossIncome = roundToCent(
    grossMonthlySalary.plus(taxableAllowances),
  )
  const totalCompensation = roundToCent(
    addMoney(grossMonthlySalary, taxableAllowances, nonTaxableAllowances),
  )

  const sss = employmentType === 'private'
    ? calculateSssEmployeeShare(taxableGrossIncome, dataset.data.sss)
    : new Decimal(0)
  const gsis = employmentType === 'government'
    ? calculateGsisEmployeeShare(taxableGrossIncome, dataset.data.gsis)
    : new Decimal(0)
  const philHealth = calculatePhilHealthEmployeeShare(
    taxableGrossIncome,
    dataset.data.philHealth,
  )
  const pagIbig = calculatePagIbigEmployeeShare(
    taxableGrossIncome,
    dataset.data.pagIbig,
  )
  const withholdingTax = calculateWithholdingTax(
    taxableGrossIncome,
    dataset.data.bir,
  )
  const totalDeductions = roundToCent(
    addMoney(
      employmentType === 'private' ? sss : gsis,
      philHealth,
      pagIbig,
      withholdingTax,
    ),
  )
  const netPay = roundToCent(
    totalCompensation.minus(totalDeductions),
  )

  return {
    grossMonthlySalary,
    taxableAllowances,
    nonTaxableAllowances,
    taxableGrossIncome,
    totalCompensation,
    sss,
    gsis,
    philHealth,
    pagIbig,
    withholdingTax,
    totalDeductions,
    netPay,
    employmentType,
    mandatoryContributionLabel:
      employmentType === 'private'
        ? 'SSS employee share'
        : 'GSIS employee share',
    mandatoryContribution:
      employmentType === 'private' ? sss : gsis,
    activeDataset: dataset,
  }
}
