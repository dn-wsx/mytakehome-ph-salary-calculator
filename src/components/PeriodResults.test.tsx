import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import { calculateSalary } from '@/calculations/salary'
import { PeriodResults } from './PeriodResults'

describe('PeriodResults', () => {
  it('shows monthly, semi-monthly, daily, and hourly gross and net values', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    render(<PeriodResults result={result} />)

    expect(screen.getByText('Monthly')).toBeInTheDocument()
    expect(screen.getByText('Semi-monthly')).toBeInTheDocument()
    expect(screen.getByText('Daily')).toBeInTheDocument()
    expect(screen.getByText('Hourly')).toBeInTheDocument()
    expect(screen.getAllByText('₱41,591.67').length).toBeGreaterThan(0)
    expect(screen.queryByText('Estimated pay')).not.toBeInTheDocument()

    const grossValue = screen.getByText('₱50,000.00')
    expect(grossValue.className).toContain('text-xl')

    const netValue = screen.getAllByText('₱41,591.67')[0]
    expect(netValue.className).toContain('text-xl')
    expect(netValue.className).toContain('dark:text-emerald-300')

    const heading = screen.getByText('Take-home results')
    const card = heading.closest('[aria-labelledby="period-results-heading"]')
    expect(card?.tagName).toBe('SECTION')
    expect(card?.querySelectorAll('article')).toHaveLength(4)
  })
})
