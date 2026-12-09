# MyTakeHome PH

MyTakeHome PH is a free, browser-based Philippine salary calculator.

**[Open MyTakeHome PH](https://dn-wsx.github.io/mytakehome-ph-salary-calculator/)**

MyTakeHome PH helps estimate take-home pay from gross monthly salary, taxable allowances, and non-taxable allowances. It also shows monthly, semi-monthly, daily, and hourly estimates.

## What it calculates

- SSS for private employees
- GSIS for government employees
- PhilHealth employee share
- Pag-IBIG employee share
- BIR monthly withholding tax
- Taxable and non-taxable allowances
- Total deductions and net take-home pay

## How to use

1. Select **Private Employee** or **Government Employee**.
2. Enter your gross monthly salary.
3. Add taxable allowance amounts.
4. Add non-taxable allowance amounts.
5. Review your period pay and monthly breakdown.

## Calculation assumptions

- A month has 22 working days.
- A workday has 8 working hours.
- Values are calculated with decimal-safe arithmetic and rounded to the nearest cent.
- The calculator uses the latest bundled or published government data available.

## Data freshness

Official government sources are checked first. For SSS, PhilHealth, and Pag-IBIG, the updater uses a validated, MIT-licensed structured fallback from `jkrmarmol/govph-contributions` when official pages do not expose an extractable dataset. The exact fallback repository commit is recorded in each published payroll-data version.

If an agency remains unavailable or exposes no structured data, MyTakeHome PH retains the last-known-valid rules and records the degraded source status. Invalid updates never replace production data.

## Important

MyTakeHome PH is a salary estimate, not a payroll system or tax filing service. Employer policies, benefits, exemptions, and employment circumstances may change the actual amount paid.

No account is required. The calculator runs in the browser and does not store salary or allowance values in a database.

## Developer setup

Requirements:

- Node.js 24 or newer
- npm 11 or newer

```sh
npm ci
npm run dev
```

## Validation

```sh
npm run lint
npm run test:run
npm run build
```

## Source and deployment

- GitHub repository: https://github.com/dn-wsx/mytakehome-ph-salary-calculator
- Live GitHub Pages calculator: https://dn-wsx.github.io/mytakehome-ph-salary-calculator/
