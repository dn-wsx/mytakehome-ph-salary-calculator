export function normalizeCurrencyInput(value: string): string {
  const withoutSymbols = value.replace(/[^\d.-]/g, '')
  const negative = withoutSymbols.startsWith('-')
  const unsigned = withoutSymbols.replace(/-/g, '')
  const [integer = '', ...decimalParts] = unsigned.split('.')
  const decimal = decimalParts.join('').slice(0, 2)
  const hasDecimal = decimalParts.length > 0
  const normalized = `${negative ? '-' : ''}${integer}${hasDecimal ? `.${decimal}` : ''}`

  return normalized === '-' ? '-' : normalized
}

export function formatCurrencyInput(value: string): string {
  const normalized = normalizeCurrencyInput(value)
  if (!normalized || normalized === '-') {
    return normalized
  }

  const negative = normalized.startsWith('-')
  const unsigned = negative ? normalized.slice(1) : normalized
  const [rawInteger = '', ...decimalParts] = unsigned.split('.')
  const integer = rawInteger.replace(/^0+(?=\d)/, '') || '0'
  const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const hasDecimal = decimalParts.length > 0

  return `${negative ? '-' : ''}${groupedInteger}${hasDecimal ? `.${decimalParts.join('').slice(0, 2)}` : ''}`
}
