export interface AllowanceEntry {
  id: string
  amount: string
}

export interface SalaryInput {
  grossMonthlySalary: string
  taxableAllowances: readonly AllowanceEntry[]
  nonTaxableAllowances: readonly AllowanceEntry[]
  employmentType?: 'private' | 'government'
}
