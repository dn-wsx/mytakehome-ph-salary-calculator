import Decimal from 'decimal.js'
import type { MoneyInput } from '@/utils/decimal'
import { divideMoney, roundToCent, toDecimal } from '@/utils/decimal'

export interface PeriodValue {
  gross: Decimal
  net: Decimal
}

export interface SalaryPeriods {
  monthly: PeriodValue
  semiMonthly: PeriodValue
  daily: PeriodValue
  hourly: PeriodValue
}

export function calculatePeriods(
  totalCompensation: MoneyInput,
  netPay: MoneyInput,
): SalaryPeriods {
  const gross = roundToCent(toDecimal(totalCompensation))
  const net = roundToCent(toDecimal(netPay))

  return {
    monthly: { gross, net },
    semiMonthly: {
      gross: divideMoney(gross, 2),
      net: divideMoney(net, 2),
    },
    daily: {
      gross: divideMoney(gross, 22),
      net: divideMoney(net, 22),
    },
    hourly: {
      gross: divideMoney(gross, 176),
      net: divideMoney(net, 176),
    },
  }
}
