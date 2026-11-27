import { calculatePeriods } from '@/calculations/periods'
import type { SalaryCalculationResult } from '@/calculations/salary'
import { formatPeso } from '@/utils/currency'

interface PeriodResultsProps {
  readonly result: SalaryCalculationResult | null
}

export function PeriodResults(props: Readonly<PeriodResultsProps>) {
  const { result } = props
  const periods = result
    ? calculatePeriods(result.totalCompensation, result.netPay)
    : null

  const cards = [
    { label: 'Monthly', period: periods?.monthly },
    { label: 'Semi-monthly', period: periods?.semiMonthly },
    { label: 'Daily', period: periods?.daily },
    { label: 'Hourly', period: periods?.hourly },
  ]

  return (
    <section aria-labelledby="period-results-heading">
      <h2 id="period-results-heading" className="sr-only">
        Take-home results
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <article
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-24px_rgba(15,23,42,0.35)] transition-colors dark:border-emerald-900/70 dark:bg-slate-900"
            key={card.label}
          >
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{card.label}</p>
            <dl className="mt-3 space-y-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">Gross</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums text-slate-950 dark:text-slate-100">
                  {card.period ? formatPeso(card.period.gross) : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">Net</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {card.period ? formatPeso(card.period.net) : '—'}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        Daily: 22 working days/month. Hourly: 8 working hours/day.
      </p>
    </section>
  )
}
