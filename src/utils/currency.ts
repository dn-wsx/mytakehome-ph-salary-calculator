import type Decimal from 'decimal.js'

export function formatPeso(value: Decimal | string | number): string {
  let numericValue: number
  if (typeof value === 'string') {
    numericValue = Number(value)
  } else if (typeof value === 'number') {
    numericValue = value
  } else {
    numericValue = Number(value.toFixed(2))
  }

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericValue)
}
