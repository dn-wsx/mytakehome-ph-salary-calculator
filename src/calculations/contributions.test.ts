import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import {
  calculatePagIbigEmployeeShare,
  calculatePhilHealthEmployeeShare,
  calculateSssEmployeeShare,
} from './contributions'

describe('SSS employee share', () => {
  it('uses the minimum salary credit below 5,250 pesos', () => {
    expect(calculateSssEmployeeShare('3000', fallbackData.data.sss).toFixed(2)).toBe('250.00')
  })

  it('moves to the next 500-peso salary credit bracket at 5,250 pesos', () => {
    expect(calculateSssEmployeeShare('5250', fallbackData.data.sss).toFixed(2)).toBe('275.00')
  })

  it('includes MPF at the 20,000-peso salary credit threshold', () => {
    expect(calculateSssEmployeeShare('20000', fallbackData.data.sss).toFixed(2)).toBe('1000.00')
  })

  it('uses the maximum salary credit at 35,000 pesos and above', () => {
    expect(calculateSssEmployeeShare('40000', fallbackData.data.sss).toFixed(2)).toBe('1750.00')
  })
})

describe('PhilHealth employee share', () => {
  it('uses the minimum monthly salary floor', () => {
    expect(calculatePhilHealthEmployeeShare('8000', fallbackData.data.philHealth).toFixed(2)).toBe('250.00')
  })

  it('applies five percent premium and a fifty percent employee share', () => {
    expect(calculatePhilHealthEmployeeShare('50000', fallbackData.data.philHealth).toFixed(2)).toBe('1250.00')
  })

  it('uses the maximum monthly salary ceiling', () => {
    expect(calculatePhilHealthEmployeeShare('150000', fallbackData.data.philHealth).toFixed(2)).toBe('2500.00')
  })
})

describe('Pag-IBIG employee share', () => {
  it('uses one percent for compensation at or below 1,500 pesos', () => {
    expect(calculatePagIbigEmployeeShare('1000', fallbackData.data.pagIbig).toFixed(2)).toBe('10.00')
  })

  it('uses two percent above 1,500 pesos', () => {
    expect(calculatePagIbigEmployeeShare('3000', fallbackData.data.pagIbig).toFixed(2)).toBe('60.00')
  })

  it('caps employee contributions at 200 pesos', () => {
    expect(calculatePagIbigEmployeeShare('10000', fallbackData.data.pagIbig).toFixed(2)).toBe('200.00')
  })
})
