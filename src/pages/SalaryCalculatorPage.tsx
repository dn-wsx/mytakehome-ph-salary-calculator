import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Moon, Sun, WalletCards } from 'lucide-react'
import { fallbackDataset as fallbackData } from '@/data/fallbackData'
import { loadPayrollData, type PayrollDataSource } from '@/data/loadPayrollData'
import { useSalaryCalculation } from '@/hooks/useSalaryCalculation'
import type { PayrollDataset } from '@/types/payroll'
import type { SalaryFormValues } from '@/utils/salarySchema'
import { salaryFormSchema } from '@/utils/salarySchema'
import { CombinedAllowancesCard } from '@/components/CombinedAllowancesCard'
import { PeriodResults } from '@/components/PeriodResults'
import { SalaryBreakdown } from '@/components/SalaryBreakdown'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { MoneyInput } from '@/components/ui/money-input'

function formatRatesUpdated(effectiveDate: string): string {
  const date = new Date(`${effectiveDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) {
    return 'Rates date unavailable'
  }

  return `Rates Updated: ${new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)}`
}

export function SalaryCalculatorPage() {
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = window.localStorage.getItem('mytakehome-theme')
    if (savedTheme) {
      return savedTheme === 'dark'
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [dataset, setDataset] = useState<PayrollDataset>(fallbackData)
  const [dataSource, setDataSource] = useState<PayrollDataSource>('fallback')
  const form = useForm<SalaryFormValues>({
    resolver: zodResolver(salaryFormSchema),
    mode: 'onChange',
    defaultValues: {
      grossMonthlySalary: '50000',
      employmentType: 'private',
      taxableAllowances: [],
      nonTaxableAllowances: [],
    },
  })
  const taxableAllowances = useFieldArray({
    control: form.control,
    name: 'taxableAllowances',
  })
  const nonTaxableAllowances = useFieldArray({
    control: form.control,
    name: 'nonTaxableAllowances',
  })
  const values = useWatch({ control: form.control }) as SalaryFormValues
  const { result, error } = useSalaryCalculation(values, dataset)

  useEffect(() => {
    let cancelled = false
    loadPayrollData().then((loaded) => {
      if (!cancelled) {
        setDataset(loaded.dataset)
        setDataSource(loaded.source)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    window.localStorage.setItem('mytakehome-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#eff6ff_0,#f8fafc_28%,#f8fafc_70%)] text-slate-900 transition-colors dark:bg-[radial-gradient(circle_at_top_left,#172554_0,#020617_32%,#020617_70%)] dark:text-slate-100">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm dark:bg-blue-500">
              <WalletCards aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                MyTakeHome PH
              </p>
              <p className="text-xs text-slate-400">Philippine salary calculator</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-500 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              {formatRatesUpdated(dataset.effectiveDate)}
              <span className="ml-2 text-[10px] uppercase tracking-wide text-slate-400">
                {dataSource === 'remote' ? 'Live' : 'Bundled'}
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={darkMode}
              onClick={() => setDarkMode((current) => !current)}
              className="dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            >
              {darkMode ? (
                <Sun aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Moon aria-hidden="true" className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-600 dark:text-blue-400">
            Salary estimate
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            Know what reaches your pocket.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base dark:text-slate-400">
            Enter your monthly compensation and allowances to estimate your BIR, SSS,
            GSIS, PhilHealth, and Pag-IBIG deductions.
          </p>
        </div>

        <fieldset
          className="mb-5 flex w-full rounded-full border border-slate-200 bg-slate-100 p-1 sm:max-w-md dark:border-slate-800 dark:bg-slate-900"
        >
          <legend className="sr-only">Employee type</legend>
          <button
            type="button"
            aria-pressed={values.employmentType === 'private'}
            onClick={() => form.setValue('employmentType', 'private', {
              shouldDirty: true,
              shouldValidate: true,
            })}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
              values.employmentType === 'private'
                ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Private Employee
          </button>
          <button
            type="button"
            aria-pressed={values.employmentType === 'government'}
            onClick={() => form.setValue('employmentType', 'government', {
              shouldDirty: true,
              shouldValidate: true,
            })}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
              values.employmentType === 'government'
                ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Government Employee
          </button>
        </fieldset>

        <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
          <form className="space-y-3 lg:min-w-0" noValidate>
            <Card className="p-5 sm:p-6">
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Salary information
                </p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
                  Gross monthly salary
                </h2>
              </div>

              <Label htmlFor="grossMonthlySalary">Gross Monthly Salary</Label>
              <div className="relative mt-2">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-slate-400">
                  ₱
                </span>
                <MoneyInput
                  id="grossMonthlySalary"
                  control={form.control}
                  name="grossMonthlySalary"
                  className="h-14 pl-9 pr-4 text-xl font-semibold tabular-nums"
                  placeholder="50,000"
                  ariaInvalid={Boolean(form.formState.errors.grossMonthlySalary)}
                />
              </div>
              {form.formState.errors.grossMonthlySalary ? (
                <p className="mt-2 text-sm text-rose-600" role="alert">
                  {form.formState.errors.grossMonthlySalary.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Your base monthly salary before deductions.
                </p>
              )}
            </Card>

            <CombinedAllowancesCard
              taxableAllowances={taxableAllowances}
              nonTaxableAllowances={nonTaxableAllowances}
              control={form.control}
            />
          </form>

          <aside className="space-y-3 lg:sticky lg:top-24">
            {error ? (
              <Card className="p-5" aria-live="polite">
                <p className="text-sm font-medium text-rose-600" role="alert">
                  {error}
                </p>
              </Card>
            ) : null}
            <PeriodResults result={result} />
            <SalaryBreakdown result={result} />
            <p className="px-1 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
              Estimate only. Actual payroll deductions may vary based on employer rules
              and employee-specific circumstances.
            </p>
          </aside>
        </div>
      </main>
    </div>
  )
}
