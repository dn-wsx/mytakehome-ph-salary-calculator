import { Plus, Trash2 } from 'lucide-react'
import type {
  Control,
  FieldPath,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFieldArrayReturn,
} from 'react-hook-form'
import type { SalaryFormValues } from '@/utils/salarySchema'
import { MoneyInput } from '@/components/ui/money-input'

type AllowanceCategory =
  | 'taxableAllowances'
  | 'nonTaxableAllowances'

interface CombinedAllowancesCardProps {
  readonly taxableAllowances: UseFieldArrayReturn<SalaryFormValues, 'taxableAllowances'>
  readonly nonTaxableAllowances: UseFieldArrayReturn<SalaryFormValues, 'nonTaxableAllowances'>
  readonly control: Control<SalaryFormValues>
}

function createAllowanceId(category: AllowanceCategory): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `${category}-${Date.now()}`
}

interface AllowanceGroupProps {
  readonly title: string
  readonly addLabel: string
  readonly category: AllowanceCategory
  readonly fields: readonly { readonly id: string }[]
  readonly control: Control<SalaryFormValues>
  readonly append: UseFieldArrayAppend<SalaryFormValues, AllowanceCategory>
  readonly remove: UseFieldArrayRemove
  readonly divided?: boolean
}

function AllowanceGroup(props: Readonly<AllowanceGroupProps>) {
  const {
    title,
    addLabel,
    category,
    fields,
    control,
    append,
    remove,
    divided = false,
  } = props

  return (
    <section
      className={
        divided
          ? 'border-t border-slate-200 pt-5 dark:border-slate-800'
          : ''
      }
    >
      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
        {title}
      </h3>

      <div className="mt-3 space-y-3">
        {fields.map((field, index) => (
          <div
            className="grid grid-cols-[minmax(112px,1fr)_40px] gap-3"
            key={field.id}
          >
            <label className="sr-only" htmlFor={`${category}-${index}-amount`}>
              Allowance amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                ₱
              </span>
              <MoneyInput
                id={`${category}-${index}-amount`}
                control={control}
                name={`${category}.${index}.amount` as FieldPath<SalaryFormValues>}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-right text-sm tabular-nums text-slate-950 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                placeholder="0.00"
              />
            </div>

            <button
              type="button"
              className="inline-flex h-11 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-4 focus:ring-rose-500/10"
              aria-label="Remove allowance"
              onClick={() => remove(index)}
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
        onClick={() =>
          append({
            id: createAllowanceId(category),
            amount: '',
          })
        }
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        {addLabel}
      </button>
    </section>
  )
}

export function CombinedAllowancesCard(props: Readonly<CombinedAllowancesCardProps>) {
  const {
    taxableAllowances,
    nonTaxableAllowances,
    control,
  } = props

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          Monthly benefits
        </p>
        <h2 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
          Allowances
        </h2>
      </div>

      <AllowanceGroup
        title="Non-Taxable / De Minimis"
        addLabel="Add non-taxable allowance"
        category="nonTaxableAllowances"
        fields={nonTaxableAllowances.fields}
        control={control}
        append={nonTaxableAllowances.append}
        remove={nonTaxableAllowances.remove}
      />

      <div className="mt-5">
        <AllowanceGroup
          title="Taxable Allowances"
          addLabel="Add taxable allowance"
          category="taxableAllowances"
          fields={taxableAllowances.fields}
          control={control}
          append={taxableAllowances.append}
          remove={taxableAllowances.remove}
          divided
        />
      </div>
    </section>
  )
}
