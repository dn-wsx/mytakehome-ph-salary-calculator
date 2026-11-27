import Decimal from 'decimal.js'

export type MoneyInput = string | number | Decimal

const CENT = new Decimal('0.01')

Decimal.set({
  precision: 40,
  rounding: Decimal.ROUND_HALF_UP,
})

export function toDecimal(value: MoneyInput): Decimal {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new TypeError('Money value must be finite')
  }

  const decimal = new Decimal(value)
  if (!decimal.isFinite()) {
    throw new TypeError('Money value must be finite')
  }

  return decimal
}

export function roundToCent(value: MoneyInput): Decimal {
  return toDecimal(value).toDecimalPlaces(CENT.decimalPlaces(), Decimal.ROUND_HALF_UP)
}

export function sumMoney(values: readonly MoneyInput[]): Decimal {
  const sum = values.reduce<Decimal>(
    (total, value) => total.plus(toDecimal(value)),
    new Decimal(0),
  )

  return roundToCent(sum)
}

export function addMoney(...values: readonly MoneyInput[]): Decimal {
  return sumMoney(values)
}

export function subtractMoney(base: MoneyInput, ...deductions: readonly MoneyInput[]): Decimal {
  const deductionTotal = sumMoney(deductions)
  return roundToCent(toDecimal(base).minus(deductionTotal))
}

export function divideMoney(value: MoneyInput, divisor: MoneyInput): Decimal {
  const divisorDecimal = toDecimal(divisor)
  if (divisorDecimal.isZero()) {
    throw new Error('Cannot divide by zero')
  }

  return roundToCent(toDecimal(value).dividedBy(divisorDecimal))
}

export function multiplyMoney(value: MoneyInput, multiplier: MoneyInput): Decimal {
  return roundToCent(toDecimal(value).times(toDecimal(multiplier)))
}
