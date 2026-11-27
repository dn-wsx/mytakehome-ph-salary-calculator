import type { SalaryCalculationResult } from '@/calculations/salary'
import { formatPeso } from '@/utils/currency'

interface SalaryBreakdownProps {
  readonly result: SalaryCalculationResult | null
}

interface BreakdownRowProps {
  readonly label: string
  readonly value: string
  readonly emphasized?: boolean
  readonly negative?: boolean
}

function getBreakdownValueClassName(
  emphasized: boolean,
  negative: boolean,
  label: string,
): string {
  if (emphasized) {
    if (label === 'Net take-home pay') {
      return 'text-lg font-bold text-slate-950 dark:text-emerald-300'
    }
    return 'text-lg font-bold text-slate-950 dark:text-white'
  }
  if (negative) {
    return 'text-sm font-medium text-slate-700 dark:text-slate-300'
  }
  return 'font-medium text-slate-900 dark:text-slate-100'
}

function BreakdownRow(props: Readonly<BreakdownRowProps>) {
  const {
    label,
    value,
    emphasized = false,
    negative = false,
  } = props
  return (
    <div
      className={`flex items-center justify-between gap-4 py-2 ${
        emphasized ? 'border-t border-slate-200 py-3 pt-3' : 'py-3'
      }`}
    >
      <dt
        className={
          emphasized
            ? 'text-sm font-semibold text-slate-900 dark:text-slate-100'
            : 'text-sm text-slate-500 dark:text-slate-400'
        }
      >
        {label}
      </dt>
      <dd
        className={`tabular-nums ${getBreakdownValueClassName(emphasized, negative, label)}`}
      >
        {negative ? '− ' : ''}
        {value}
      </dd>
    </div>
  )
}

export function SalaryBreakdown(props: Readonly<SalaryBreakdownProps>) {
  const { result } = props
  const value = (amount: Parameters<typeof formatPeso>[0]) =>
    result ? formatPeso(amount) : '—'

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 transition-colors dark:border-slate-800 dark:bg-slate-900" aria-labelledby="breakdown-heading">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          Full breakdown
        </p>
        <h2 id="breakdown-heading" className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">
          Monthly salary breakdown
        </h2>
      </div>

      {result ? (
        <dl>
          <BreakdownRow
            label="Gross monthly salary"
            value={value(result.grossMonthlySalary)}
          />
          <BreakdownRow
            label="Taxable allowances"
            value={value(result.taxableAllowances)}
          />
          <BreakdownRow
            label="Non-taxable allowances"
            value={value(result.nonTaxableAllowances)}
          />
          <BreakdownRow
            label="Total compensation"
            value={value(result.totalCompensation)}
            emphasized
          />

          <div className="my-3 border-t border-slate-100" />

          <BreakdownRow
            label="Taxable gross income"
            value={value(result.taxableGrossIncome)}
            emphasized
          />
          <BreakdownRow
            label={result.mandatoryContributionLabel}
            value={value(result.mandatoryContribution)}
            negative
          />
          <BreakdownRow
            label="PhilHealth employee share"
            value={value(result.philHealth)}
            negative
          />
          <BreakdownRow
            label="Pag-IBIG employee share"
            value={value(result.pagIbig)}
            negative
          />
          <BreakdownRow
            label="Withholding tax"
            value={value(result.withholdingTax)}
            negative
          />
          <BreakdownRow
            label="Net take-home pay"
            value={value(result.netPay)}
            emphasized
          />
        </dl>
      ) : (
        <p className="text-sm text-slate-500">Enter a valid gross monthly salary to see the breakdown.</p>
      )}
    </section>
  )
}
