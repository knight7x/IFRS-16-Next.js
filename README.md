# LeaseAccounting

[IFRS 16 lease calculator](https://www.leaseaccounting.software/) built with Next.js, React and TypeScript.

## Run locally

Use Node.js 22 or 24 and npm. Install with `npm ci`, run `npm run dev` and open http://localhost:3000. The calculators, sample cases and printable tables work without service credentials.

Run these checks separately so that Next.js can finish generating its route types.

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

## Optional services

Configure these in the hosting environment or an untracked `.env.local`.

- Clerk uses `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` for accounts. The middleware allows the production domains and localhost on port 3000 in development.
- Neon uses `NEON_DATABASE_URL` or `DATABASE_URL` for history and the discussion board. See `db/schema.ts` for the existing schema. Guest calculations stay in session storage. Signed-in saves retain the last ten inputs per account and history recalculates them on demand. The app ignores legacy anonymous history. This release does not migrate or delete those records.
- Resend uses `RESEND_API_KEY` and an optional verified sender in `FEEDBACK_FROM`. The form reports delivery errors to the user. Set up a development recipient before testing email delivery.

## Calculations

- `lib/workspace.ts` validates and converts input strings, including older saved calculations.
- `lib/schedule.ts` builds calendar periods, discounts cash flows and balances journals. Payment dates use the opening day for advance payments and the closing day for arrears. The month anchor is clamped in shorter months. Nominal and effective annual rates are distinct.
- `lib/ifrs16Math.ts` measures lessee, lessor and seller-lessee contracts. The lessee engine in `lib/lessee.ts` supports multiple changes at distinct payment boundaries. `lib/lesseeJournal.ts` rounds movements between carrying amounts and splits accruals at reporting cut-offs. `lib/lesseeInputs.ts` parses payment series and assessed options. `lib/sale.ts` measures sales and failed transfers, separates financing and builds both parties’ schedules. `lib/saleJournal.ts` and `lib/saleReport.ts` reconcile dated cash, changes and reporting balances.
- `lib/reporting.ts` produces single-contract extracts for a rolling year or a specified lessee or lessor period, prorating partial periods by days. `lib/tables.ts` supplies both the browser and the Excel export. Calculate in the app to refresh workbook values.
- `tests/` checks independent present values, contract changes, end balances, debit and credit totals, reporting dates and workbook exports.

Use the [calculator guide](https://www.leaseaccounting.software/resources/documentation) to review assumptions and the [IFRS 16 standard](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/) to assess each contract.


## Lessee verification

The lessee tests reference [IFRS 16 Illustrative Examples 13 to 19](https://beta.finance.gov.au/sites/default/files/2026-10/attachment-c-ifrs16-illustrative-examples-ie-01-16.pdf). Calendar dates are illustrative. Example 15 uses illustrative amounts because it demonstrates classification. The papers round intermediate figures to whole currency units. Tests also discount cash flows independently using unrounded rates.

Run `npm test` to check journals, account clearance, successive changes, earlier cut-offs, cost and valuation models, service allocation, initial payments and workbook output. The public [lessee guide](https://www.leaseaccounting.software/solutions/lessee) explains supported assumptions and limits. Use a separate valuation for off-cycle modifications and irregular dates.

## Lessor verification

The [lessor guide](https://www.leaseaccounting.software/solutions/lessor) covers finance, manufacturer or dealer and operating leases. The measurement functions in `lib/lessor.ts` retain the original cash flows so reporting dates before a change use the terms then in force. `lib/lessorJournal.ts` splits accruals at reporting boundaries. `lib/lessorReport.ts` reconciles gross investment, the loss allowance, lease receipts and asset movements to the posted amounts. The maturity bridge follows IFRS 16.94 and shows the discounted unguaranteed residual separately.

Use `npm test` for independent discounting checks, year-end and interim movements, classification changes, settlement and workbook comparisons. Use `node --import tsx tests/lessorStress.ts` to reproduce 2,400 additional cases covering advances, arrears, irregular instalment amounts, month-end dates, modified terms and valuation adjustments.

The inputs assume one lease component, an optional distinct service provided evenly within each period, and full payment on the scheduled dates. The lessor supplies the classification and the estimates for valuation and impairment. A guaranteed floor includes eligible third-party guarantees. At expiry only a shortfall against that floor produces guarantee cash. Manufacturer or dealer cost of sales uses the residual discounted at the market rate. If fair value caps revenue, the periodic yield is solved against the recognised investment.

One change can be modelled at the start of a later payment period. A reduction in the unguaranteed estimate uses the unchanged discount rate. Continuing finance modifications assume no derecognition under IFRS 9. A replacement operating asset starts at the preceding net investment. Separate additions and replacement leases have their own schedules. Credit-impaired assets, bad debt write-offs, uncollected operating rent, linked head leases, multiple or off-cycle changes and portfolio disclosures require separate analysis.

## Sale and leaseback verification

The [sale and leaseback guide](https://www.leaseaccounting.software/solutions/sale-and-leaseback) describes the transfer assessment, pricing adjustments, payment policies and buyer classification. The [IASB amendments to IFRS 16](https://www.efrag.org/system/files/sites/webpublishing/Project%20Documents/2006160816445620/Published%20Amendments%20-%20Lease%20Liability%20in%20a%20Sale%20and%20Leaseback%20Amendments%20to%20IFRS%2016.pdf) include amended Example 24 and new Example 25.

Example 24 discounts all 18 payments before rounding. This gives a gain of 240,355.99 compared with 240,355 using the published illustration’s rounded amounts. The buyer life of 30 years is illustrative. In Example 25 the fixed floor of 85,000 and year-one cash equal to forecast are illustrative. Both policies use the assessed 25% retained share. The expected method adjusts the final scheduled payment for the small rounding difference in the published estimates. The equal method uses an unrounded annuity.

The preparer supplies the IFRS 15 conclusion, valuation evidence, discount rates and buyer classification. The model assumes settlement on due dates, a proportional allocation of fixed payments to any separate borrowing and variable rent in arrears. Later variable cash remains a forecast until entered. Seller-only fixed schedules accept one change at a payment boundary. Assess other changes, transaction costs, tax and impairment separately. Asset depreciation shown for a buyer or a failed sale covers the modelled contract term.

Run `npm test` to check the examples, original and revised cash flows, both sets of journals and Excel output. Run `node --import tsx tests/saleStress.ts` for 2,400 additional scenarios. It checks journal balances, account clearance, cash reconciliation and reporting cut-offs. It independently checks the asset floor when a proposed rent reduction cannot be modelled.

## Disclosures and saved calculations

Use a stable lease reference and one entity name per reporting company. History keeps up to ten recent calculations per account, skipping immediate identical saves. Saving a changed calculation can displace the oldest one. Export older work before relying on it. Renaming changes the saved reference only. Deletion is permanent. Neither operation updates the active draft.

### Lease portfolios

Signed-in users can explicitly copy a schedule or a Recent entry into a named portfolio for one reporting entity and currency. Open a saved lease, recalculate and select Save version to append a snapshot of the inputs and an optional note. The latest lease version feeds disclosures. Comparisons use the current engine. Keep dated exports for original amounts. Archives retain version history. Only a confirmed deletion from Archived deletes the lease and its versions. Recent calculations and browser drafts remain independent.

The additive migration in `drizzle/0002_lease_portfolios.sql` creates three separate tables in the public schema. Apply it with the normal migration process before deployment if the application role cannot create tables. For existing installations, the first explicit portfolio creation runs the same idempotent SQL under a transaction lock if the tables are missing. Reading History never triggers migration. This release does not import or purge existing calculations. Writes use the authenticated account and a per-owner lock. Version inserts check the expected latest version, and restoring makes a new version. No background jobs or billing settings are required.

Choose one version of each contract for the same entity and currency. Calculations use a common reporting period and optional prior-year comparison. The register includes linked schedules. Lease summaries overlap with the detailed tables. Seller and buyer books remain separate. Forecast variable payments, missing loss allowances, commitments and entity-specific judgements require review. The calculator does not translate currencies or establish whether the selection is complete.

The four-sheet disclosure workbook and printable note include any narrative entered for the current report. Export before leaving the tab. Disclosure notes and report-only changes are transient.

Run `npm test` for all worked examples, workbook checks and an isolated PostgreSQL history test. Run `node --import tsx tests/disclosureStress.ts` for 1,200 reproducible comparisons with ledger and cash-flow checks. The tests do not need live credentials.
