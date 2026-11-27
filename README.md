# MyTakeHome PH

MyTakeHome PH is a fully static Philippine salary and take-home pay calculator built with React, TypeScript, Vite, Tailwind CSS, and shadcn-style components.

It estimates:

- SSS employee share
- GSIS employee share for government employees
- GSIS employee share for government employees
- PhilHealth employee share
- Pag-IBIG employee share
- BIR withholding tax
- Monthly, semi-monthly, daily, and hourly gross and net pay

This application is an estimate, not a payroll or tax-filing system.

## Setup

Requirements:

- Node.js 24 or newer
- npm 11 or newer

Install and run locally:

```sh
npm ci
npm run dev
```

The local development server prints the available URL.

## Quality Checks

```sh
npm run lint
npm run test:run
npm run build
```

Run tests in watch mode:

```sh
npm run test
```

## Calculation Assumptions

- Taxable gross income equals gross monthly salary plus taxable allowances.
- Total compensation includes gross salary, taxable allowances, and non-taxable allowances.
- SSS or GSIS, PhilHealth, Pag-IBIG, and withholding tax are calculated from taxable gross income.
- Net pay is total compensation less all four employee deductions.
- A month has 22 working days.
- A workday has 8 working hours.
- Currency calculations use decimal-safe arithmetic and half-up cent rounding.

## Architecture

The calculation engine is independent of React and lives under `src/calculations/`.

- `src/calculations/contributions.ts`: SSS, GSIS, PhilHealth, and Pag-IBIG
- `src/calculations/withholdingTax.ts`: BIR withholding tax
- `src/calculations/salary.ts`: compensation and deduction pipeline
- `src/calculations/periods.ts`: monthly and period conversions
- `src/utils/decimal.ts`: decimal-safe financial arithmetic

The UI lives under `src/components/`, `src/pages/`, and `src/hooks/`.

## Payroll Data

The repository publishes payroll data as static JSON:

- `public/data/latest.json`: latest published dataset
- `public/data/versions/`: historical datasets
- `public/data/changelog/`: update changelog entries
- `src/data/fallback/latest.json`: bundled last-known-valid fallback

The website first attempts to load `public/data/latest.json` and falls back to the bundled dataset if the remote request fails or the payload is invalid.

Official source domains are restricted to:

- BIR: `www.bir.gov.ph`
- SSS: `www.sss.gov.ph`
- GSIS: `www.gsis.gov.ph`
- PhilHealth: `www.philhealth.gov.ph`
- Pag-IBIG Fund: `www.pagibigfund.gov.ph`

The source allowlist is maintained in `scripts/source-manifest.json`.

## Data Maintenance

Run the daily updater locally for source comparison:

```sh
npm run data:update
```

To publish a validated candidate dataset, set `PAYROLL_DATA_CANDIDATE` to a local JSON file before running the updater:

```sh
PAYROLL_DATA_CANDIDATE=/path/to/candidate.json npm run data:update
```

The updater:

1. Downloads only allowlisted official source URLs.
2. Stops unchanged if source hashes are unchanged.
3. Validates the candidate dataset and source provenance.
4. Temporarily stages the candidate, runs tests and a production build, then publishes only when every check passes.
5. Preserves historical version files and updates latest and bundled fallback data.
6. Records source and effective-date metadata in the changelog.

The `.github/workflows/data-maintenance.yml` workflow performs this check daily and can commit and publish only after validation.

## GitHub Pages

The Vite base path is:

```text
/mytakehome-ph-salary-calculator/
```

In the GitHub repository settings:

1. Open Pages.
2. Set Source to GitHub Actions.
3. Push to `main`.

The `.github/workflows/ci.yml` workflow:

- Runs linting, tests, and the production build.
- Stops deployment if a quality gate fails.
- Deploys passing main-branch builds to GitHub Pages.

## Rollback

For an application issue:

1. Restore the previous passing commit or revert the affected files.
2. Push to `main`.
3. Confirm the CI and GitHub Pages workflow completes successfully.

For a payroll dataset issue:

1. Restore the prior `public/data/latest.json`, bundled fallback, and version file set.
2. Run linting, tests, and the production build.
3. Push the restored files through the normal CI workflow.
