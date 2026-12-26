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
- `lib/ifrs16Math.ts` measures lessee, lessor and seller-lessee contracts. The lessee model supports one change at a payment boundary. The seller-lessee model accepts a user assessment of the sale, fixed payments and a shared rate for additional financing. Review other arrangements separately.
- `lib/reporting.ts` produces single-contract extracts for a rolling year, prorating partial periods by days. `lib/tables.ts` supplies both the browser and the Excel export. Calculate in the app to refresh workbook values.
- `tests/` checks independent present values, contract changes, end balances, debit and credit totals, reporting dates and workbook exports.

Use the [calculator guide](https://www.leaseaccounting.software/resources/documentation) to review assumptions and the [IFRS 16 standard](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/) to assess each contract.
