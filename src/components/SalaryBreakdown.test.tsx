import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { payrollFixture as fallbackData } from '@/tests/payrollFixture'
import { calculateSalary } from '@/calculations/salary'
import { SalaryBreakdown } from './SalaryBreakdown'

describe('SalaryBreakdown', () => {
  it('shows compensation totals and every mandatory deduction', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        taxableAllowances: [{ id: '1', amount: '3000' }],
        nonTaxableAllowances: [{ id: '2', amount: '2000' }],
      },
      fallbackData,
    )

    render(<SalaryBreakdown result={result} />)

    expect(screen.getByText('Gross monthly salary')).toBeInTheDocument()
    expect(screen.getByText('Taxable allowances')).toBeInTheDocument()
    expect(screen.getByText('Non-taxable allowances')).toBeInTheDocument()
    expect(screen.getByText('Taxable gross income')).toBeInTheDocument()
    expect(screen.getByText('SSS employee share')).toBeInTheDocument()
    expect(screen.getByText('PhilHealth employee share')).toBeInTheDocument()
    expect(screen.getByText('Pag-IBIG employee share')).toBeInTheDocument()
    expect(screen.getByText('Withholding tax')).toBeInTheDocument()
    expect(screen.getByText('Net take-home pay')).toBeInTheDocument()

    const netLabel = screen.getByText('Net take-home pay')
    expect(netLabel.parentElement?.className).toContain('py-3')
    expect(netLabel.nextElementSibling?.className).toContain('text-lg')
    expect(netLabel.nextElementSibling?.className).toContain('dark:text-emerald-300')

    const card = netLabel.closest('section')
    expect(card?.className).toContain('p-6')
  })

  it('shows GSIS for government employees', () => {
    const result = calculateSalary(
      {
        grossMonthlySalary: '50000',
        employmentType: 'government',
        taxableAllowances: [],
        nonTaxableAllowances: [],
      },
      fallbackData,
    )

    render(<SalaryBreakdown result={result} />)

    expect(screen.getByText('GSIS employee share')).toBeInTheDocument()
    expect(screen.queryByText('SSS employee share')).not.toBeInTheDocument()
  })
})
