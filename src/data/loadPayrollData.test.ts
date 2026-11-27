import { describe, expect, it, vi } from 'vitest'
import { fallbackDataset } from './fallbackData'
import { loadPayrollData } from './loadPayrollData'

describe('payroll remote data loader', () => {
  it('loads a valid remote latest dataset', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(fallbackDataset), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const loaded = await loadPayrollData({
      remoteUrl: 'https://example.test/data/latest.json',
      fetchImpl,
    })

    expect(loaded.source).toBe('remote')
    expect(loaded.dataset.version).toBe(fallbackDataset.version)
  })

  it('falls back when the remote endpoint is unavailable', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('network unavailable')
    })

    const loaded = await loadPayrollData({
      remoteUrl: 'https://example.test/data/latest.json',
      fetchImpl,
    })

    expect(loaded.source).toBe('fallback')
    expect(loaded.dataset).toBe(fallbackDataset)
  })

  it('falls back when the remote payload is invalid', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ version: 'invalid' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const loaded = await loadPayrollData({
      remoteUrl: 'https://example.test/data/latest.json',
      fetchImpl,
    })

    expect(loaded.source).toBe('fallback')
    expect(loaded.dataset).toBe(fallbackDataset)
  })
})
