import Decimal from 'decimal.js'
import type {
  GsisData,
  PagIbigData,
  PhilHealthData,
  SssData,
} from '@/types/payroll'
import {
  addMoney,
  roundToCent,
  toDecimal,
  type MoneyInput,
} from '@/utils/decimal'

export function calculateSssEmployeeShare(
  taxableGrossIncome: MoneyInput,
  data: SssData,
): Decimal {
  const income = toDecimal(taxableGrossIncome)
  if (income.lte(0)) {
    return new Decimal(0)
  }

  const minimum = toDecimal(data.minimumSalaryCredit)
  const maximum = toDecimal(data.maximumSalaryCredit)
  const regularMaximum = toDecimal(data.regularSalaryCreditMaximum)
  const step = toDecimal(data.salaryCreditStep)
  const steppedCredit = income.dividedBy(step).ceil().times(step)
  const salaryCredit = Decimal.min(Decimal.max(steppedCredit, minimum), maximum)

  const regularShare = roundToCent(
    Decimal.min(salaryCredit, regularMaximum).times(
      toDecimal(data.regularEmployeeRate),
    ),
  )

  const mpfStart = toDecimal(data.mpfStartSalaryCredit)
  const mpfShare = salaryCredit.gte(mpfStart)
    ? roundToCent(
      salaryCredit.minus(mpfStart).times(toDecimal(data.mpfEmployeeRate)),
    )
    : new Decimal(0)

  return roundToCent(addMoney(regularShare, mpfShare))
}

export function calculateGsisEmployeeShare(
  taxableGrossIncome: MoneyInput,
  data: GsisData,
): Decimal {
  const income = toDecimal(taxableGrossIncome)
  if (income.lte(0)) {
    return new Decimal(0)
  }

  return roundToCent(
    income.times(toDecimal(data.employeeShareRate)),
  )
}

export function calculatePhilHealthEmployeeShare(
  taxableGrossIncome: MoneyInput,
  data: PhilHealthData,
): Decimal {
  const income = toDecimal(taxableGrossIncome)
  if (income.lte(0)) {
    return new Decimal(0)
  }

  const floor = toDecimal(data.minimumMonthlySalary)
  const ceiling = toDecimal(data.maximumMonthlySalary)
  const monthlySalary = Decimal.min(Decimal.max(income, floor), ceiling)
  const premium = roundToCent(
    monthlySalary.times(toDecimal(data.premiumRate)),
  )

  return roundToCent(
    premium.times(toDecimal(data.employeeShareRate)),
  )
}

export function calculatePagIbigEmployeeShare(
  taxableGrossIncome: MoneyInput,
  data: PagIbigData,
): Decimal {
  const income = toDecimal(taxableGrossIncome)
  if (income.lte(0)) {
    return new Decimal(0)
  }

  const compensationCeiling = toDecimal(data.maximumMonthlyCompensation)
  const compensation = Decimal.min(income, compensationCeiling)
  const lowIncomeCeiling = toDecimal(data.lowIncomeCeiling)
  const rate = compensation.lte(lowIncomeCeiling)
    ? toDecimal(data.lowIncomeEmployeeRate)
    : toDecimal(data.standardEmployeeRate)

  const calculatedShare = roundToCent(compensation.times(rate))
  const maximumShare = toDecimal(data.maximumEmployeeShare)
  return roundToCent(Decimal.min(calculatedShare, maximumShare))
}
