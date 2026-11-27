import { describe, expect, it } from 'vitest'
import {
  addMoney,
  divideMoney,
  roundToCent,
  subtractMoney,
  sumMoney,
} from './decimal'

describe('decimal money arithmetic', () => {
  it('rounds a cent boundary with half-up rounding', () => {
    expect(roundToCent('1.005').toFixed(2)).toBe('1.01')
  })

  it('adds decimal allowances without binary floating-point artifacts', () => {
    expect(addMoney('0.10', '0.20').toFixed(2)).toBe('0.30')
  })

  it('sums allowance values and rounds once to cents', () => {
    expect(sumMoney(['100.10', '200.20', '0.005']).toFixed(2)).toBe('300.31')
  })

  it('subtracts deductions from compensation', () => {
    expect(subtractMoney('50000', '1250.25', '1500.75').toFixed(2)).toBe('47249.00')
  })

  it('divides period values and rounds to cents', () => {
    expect(divideMoney('50000', 22).toFixed(2)).toBe('2272.73')
  })

  it('preserves large salary precision', () => {
    expect(addMoney('999999999.99', '0.01').toFixed(2)).toBe('1000000000.00')
  })
})
