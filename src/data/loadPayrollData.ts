import type { PayrollDataset } from '@/types/payroll'
import { fallbackDataset } from './fallbackData'
import { validatePayrollDataset } from './validatePayrollData'

export type PayrollDataSource = 'remote' | 'fallback'

export interface LoadedPayrollData {
  dataset: PayrollDataset
  source: PayrollDataSource
}

export interface LoadPayrollDataOptions {
  remoteUrl?: string
  fetchImpl?: typeof fetch
}

function defaultRemoteUrl(): string {
  const baseUrl = import.meta.env.BASE_URL || '/'
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`

  if (typeof window === 'undefined') {
    return `${normalizedBase}data/latest.json`
  }

  return new URL(`${normalizedBase}data/latest.json`, window.location.origin).toString()
}

export async function loadPayrollData(
  options: LoadPayrollDataOptions = {},
): Promise<LoadedPayrollData> {
  const fetchImpl = options.fetchImpl ?? fetch
  const remoteUrl = options.remoteUrl ?? defaultRemoteUrl()

  try {
    const response = await fetchImpl(remoteUrl, {
      cache: 'no-cache',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      throw new Error(`Payroll data request failed: ${response.status}`)
    }

    const payload: unknown = await response.json()
    const validation = validatePayrollDataset(payload)
    if (!validation.success) {
      throw new Error(`Invalid remote payroll data: ${validation.errors.join(', ')}`)
    }

    return {
      dataset: validation.data,
      source: 'remote',
    }
  } catch {
    return {
      dataset: fallbackDataset,
      source: 'fallback',
    }
  }
}
