export interface PayrollSource {
  agency: 'BIR' | 'SSS' | 'GSIS' | 'PhilHealth' | 'Pag-IBIG'
  name: string
  url: string
  effectiveDate: string
}

export interface SssData {
  effectiveDate: string
  minimumSalaryCredit: string
  maximumSalaryCredit: string
  salaryCreditStep: string
  regularSalaryCreditMaximum: string
  regularEmployeeRate: string
  mpfEmployeeRate: string
  mpfStartSalaryCredit: string
}

export interface GsisData {
  effectiveDate: string
  employeeShareRate: string
}

export interface PhilHealthData {
  effectiveDate: string
  premiumRate: string
  employeeShareRate: string
  minimumMonthlySalary: string
  maximumMonthlySalary: string
}

export interface PagIbigData {
  effectiveDate: string
  lowIncomeCeiling: string
  lowIncomeEmployeeRate: string
  standardEmployeeRate: string
  maximumMonthlyCompensation: string
  maximumEmployeeShare: string
}

export interface BirBracket {
  lowerInclusive: string
  upperExclusive: string | null
  fixedTax: string
  excessOver: string
  excessRate: string
}

export interface BirData {
  effectiveDate: string
  withholdingTaxType: 'monthly'
  brackets: readonly BirBracket[]
}

export interface PayrollDataset {
  version: string
  effectiveDate: string
  publishedAt: string
  sources: {
    bir: PayrollSource
    sss: PayrollSource
    gsis: PayrollSource
    philHealth: PayrollSource
    pagIbig: PayrollSource
  }
  changeSummary: string
  previousVersion: string | null
  fallbackSources?: {
    provider: string
    repository: string
    revision: string
    urls: Record<'sss' | 'philHealth' | 'pagIbig', string>
  }
  data: {
    bir: BirData
    sss: SssData
    gsis: GsisData
    philHealth: PhilHealthData
    pagIbig: PagIbigData
  }
}
