import fallbackJson from './fallback/latest.json'
import type { PayrollDataset } from '@/types/payroll'
import { validatePayrollDataset } from './validatePayrollData'

const validation = validatePayrollDataset(fallbackJson)
if (!validation.success) {
  throw new Error(`Invalid bundled payroll dataset: ${validation.errors.join(', ')}`)
}

export const fallbackDataset: PayrollDataset = validation.data
