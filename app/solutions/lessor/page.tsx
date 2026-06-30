import React from 'react';
import Link from 'next/link';
import { Landmark, Factory, TrendingUp, Building, FileText, RefreshCw } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 Lessor Accounting | Finance & Operating Lease Calculator | LeaseAccounting.software',
  description: 'IFRS 16 lessor accounting for finance leases and operating leases. Calculate NIL, UFI, GIL, and finance income schedules. Handles financier and manufacturer/dealer lessors.'
};

export default function LessorPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Solutions</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>IFRS 16 Lessor</span>
      </div>

      {/* Hero Section */}
      <div style={{ textAlign: 'center', padding: '80px 24px 40px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{
          display: 'inline-block',
          border: '1px solid rgba(0, 194, 212, 0.4)',
          color: '#00C2D4',
          fontSize: '12px',
          fontWeight: '600',
          padding: '4px 14px',
          borderRadius: '999px',
          backgroundColor: 'rgba(0, 194, 212, 0.08)',
          marginBottom: '20px',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          IFRS 16 Lessor Accounting
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Finance Lease & Operating Lease Accounting for Lessors
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          IFRS 16 separates lessors into two fundamentally different accounting models. The engine handles both. Whether you are a financial institution recognizing a Net Investment in Lease or a manufacturer dealer recognizing Day 1 selling profit, every calculation — from implicit rate determination to UFI reconciliation — is automated and audit-ready.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>2</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Lessor Types Handled</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>NIL</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Net Investment Calculated</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>GRV + UGRV</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Both Residual Values</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Day 1</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Selling Profit Recognized</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Landmark className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Finance Lease Classification & Recognition</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              A lessor classifies a lease as a finance lease when it transfers substantially all the risks and rewards incidental to ownership. IFRS 16 does not prescribe percentage thresholds — classification is based on the substance of the transaction. At commencement, a finance lessor derecognizes the underlying asset and recognizes a Net Investment in Lease equal to the present value of all lease payments plus any unguaranteed residual value, discounted at the rate implicit in the lease.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>NIL calculated as PV of (lease payments + UGRV) at implicit rate</li>
              <li style={{ marginBottom: '8px' }}>For financier lessors: NIL equals fair value plus initial direct costs</li>
              <li>Commencement entry: Dr Net Investment in Lease / Cr Cash or Asset</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Factory className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Manufacturer & Dealer Lessor</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              A dealer or manufacturer who provides their inventory items on lease recognizes a selling profit on Day 1, just as they would in a cash sale. Revenue is the lower of the fair value of the underlying asset or the present value of lease payments discounted at a market interest rate — specifically to prevent artificially low rates from inflating Day 1 profit. Initial direct costs are expensed immediately rather than capitalized.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Revenue = lower of fair value or PV at market rate (not implicit rate)</li>
              <li style={{ marginBottom: '8px' }}>Cost of sales = cost of asset less PV of unguaranteed residual value</li>
              <li>IDC expensed at commencement — cannot be capitalized for dealers</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <TrendingUp className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Finance Income Schedule</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              After Day 1, the lessor recognizes finance income over the lease term using the effective interest method — producing a constant periodic rate of return on the net investment. The amortization schedule differs from the lessee's in one critical respect: the final period closing balance does not close to zero. It closes to the unguaranteed residual value, representing the asset value that remains with the lessor.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Effective interest method: constant rate on net investment</li>
              <li style={{ marginBottom: '8px' }}>Final period closing balance equals UGRV, not zero</li>
              <li>GRV included in final period cash receipt, not in running schedule</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Building className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Operating Lease Treatment</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              When a lease does not transfer substantially all risks and rewards, the lessor retains the underlying asset on its balance sheet and continues to depreciate it per IAS 16. Rental income is recognized on a straight-line basis or another systematic basis over the lease term. Initial direct costs are added to the carrying amount of the leased asset and recognized over the lease term on the same basis as the rental income.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Asset stays on lessor balance sheet, depreciated per IAS 16 policy</li>
              <li style={{ marginBottom: '8px' }}>Rental income straight-lined over lease term regardless of payment pattern</li>
              <li>IDC added to asset carrying amount and amortized over lease term</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <FileText className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>NIL Disclosure Note — Full Reconciliation</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              IFRS 16 paragraph 94 requires lessors to provide a maturity analysis of undiscounted lease payments receivable and a reconciliation from gross investment to net investment. The engine generates the complete disclosure note automatically for any reporting date. Each year of receipts is shown individually for the first five years. The reconciliation explicitly identifies the unearned finance income balance and the unguaranteed residual value.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Year-by-year maturity analysis for first five years then aggregated</li>
              <li style={{ marginBottom: '8px' }}>GIL to NIL reconciliation showing UFI deduction</li>
              <li>UGRV disclosed separately as required by IFRS 16 para 94(c)</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <RefreshCw className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Lessor Lease Modifications</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              When a finance lease is modified and the modification is not accounted for as a separate lease, the lessor applies IFRS 9 Financial Instruments. The net investment in lease is remeasured at the original implicit rate using the modified cash flows. Any difference between the old NIL and the new NIL is recognized immediately in profit or loss — the opposite of lessee accounting where the adjustment goes to the ROU asset.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>IFRS 9 remeasurement using original implicit rate always</li>
              <li style={{ marginBottom: '8px' }}>Adjustment gain or loss goes to P&L, not to an asset</li>
              <li>Reclassification to operating lease if criteria would not have been met at inception</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Finance lessor or operating lessor — both fully handled
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            Input your lease terms and see the complete NIL schedule, UFI reconciliation, and disclosure note.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Open Lessor Calculator →
          </Link>
        </div>
      </div>
    </div>
  );
}
