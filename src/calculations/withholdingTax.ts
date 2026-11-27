import Decimal from 'decimal.js'
import type { BirData } from '@/types/payroll'
import { roundToCent, toDecimal, type MoneyInput } from '@/utils/decimal'

export function calculateWithholdingTax(
  taxableGrossIncome: MoneyInput,
  data: BirData,
): Decimal {
  const income = toDecimal(taxableGrossIncome)
  if (income.lte(0)) {
    return new Decimal(0)
  }

  for (const bracket of data.brackets) {
    const lower = toDecimal(bracket.lowerInclusive)
    const upper = bracket.upperExclusive
      ? toDecimal(bracket.upperExclusive)
      : null

    if (
      income.gte(lower)
      && (upper === null || income.lt(upper))
    ) {
      const fixedTax = toDecimal(bracket.fixedTax)
      const excessOver = toDecimal(bracket.excessOver)
      const excessRate = toDecimal(bracket.excessRate)
      const excessTax = income.minus(excessOver).times(excessRate)

      return roundToCent(fixedTax.plus(excessTax))
    }
  }

  return new Decimal(0)
}
