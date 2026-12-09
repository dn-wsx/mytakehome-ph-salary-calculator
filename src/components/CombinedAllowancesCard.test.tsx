import { fireEvent, render, screen } from '@testing-library/react'
import { useFieldArray, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'
import type { SalaryFormValues } from '@/utils/salarySchema'
import { CombinedAllowancesCard } from './CombinedAllowancesCard'

function Harness() {
  const { control } = useForm<SalaryFormValues>({
    defaultValues: {
      grossMonthlySalary: '50000',
      employmentType: 'private',
      taxableAllowances: [
        { id: 'taxable-1', amount: '3000' },
      ],
      nonTaxableAllowances: [
        { id: 'nontaxable-1', amount: '2000' },
      ],
    },
  })
  const taxable = useFieldArray({
    control,
    name: 'taxableAllowances',
  })
  const nonTaxable = useFieldArray({
    control,
    name: 'nonTaxableAllowances',
  })

  return (
    <CombinedAllowancesCard
      taxableAllowances={taxable}
      nonTaxableAllowances={nonTaxable}
      control={control}
    />
  )
}

describe('CombinedAllowancesCard', () => {
  it('shows both allowance groups in one card', () => {
    render(<Harness />)

    expect(screen.getByText('Allowances')).toBeInTheDocument()
    expect(screen.getByText('Non-Taxable / De Minimis')).toBeInTheDocument()
    expect(screen.getByText('Taxable Allowances')).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Allowance name')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('2,000')).toBeInTheDocument()
    expect(screen.getByDisplayValue('3,000')).toBeInTheDocument()
  })

  it('adds each allowance type independently', () => {
    render(<Harness />)

    fireEvent.click(
      screen.getByRole('button', { name: 'Add non-taxable allowance' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Add taxable allowance' }),
    )

    expect(screen.getAllByPlaceholderText('0.00')).toHaveLength(4)
  })

  it('uses one outer card with independent allowance sections', () => {
    render(<Harness />)

    const card = screen.getByText('Allowances').closest('section')
    expect(card?.tagName).toBe('SECTION')
    expect(card?.querySelectorAll('section')).toHaveLength(2)
  })
})
