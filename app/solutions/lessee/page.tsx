import React from 'react';
import Link from 'next/link';
import { BarChart3, Building2, TrendingDown, RefreshCw, FileText, Download } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 Lessee Accounting Calculator | LeaseAccounting.software',
  description: 'Calculate Right-of-Use assets and lease liabilities under IFRS 16. Generate amortization schedules, journal entries, and disclosure notes in under 60 seconds. Free. No signup.'
};

export default function LesseePage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Solutions</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>IFRS 16 Lessee</span>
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
          IFRS 16 Lessee Accounting
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Right-of-Use Asset & Lease Liability, Solved
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          The complete IFRS 16 lessee calculation engine. Input your lease parameters and receive a full amortization schedule, dated journal entries, ROU asset depreciation table, and audit-ready disclosure extracts — all in under 60 seconds. No spreadsheets. No manual calculations. No margin for error.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>6</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Modification Types Handled</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>190+</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Global Currencies</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>&lt; 60s</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Full Schedule Generated</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Free</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>No Account Required</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <BarChart3 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Lease Liability Amortization Schedule</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              The foundation of IFRS 16 lessee accounting. At commencement, the lease liability is recognized at the present value of future lease payments discounted at the incremental borrowing rate or implicit rate. The engine generates a complete period-by-period schedule showing opening balance, interest expense calculated using the effective interest method, lease payment, and closing balance — with an exact calendar date on every row.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Monthly, quarterly, and annual payment frequency</li>
              <li>In advance and in arrears payment timing, both correctly modelled</li>
              <li>Final period hardcoded to zero — floating point drift eliminated</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <Building2 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Right-of-Use Asset Recognition</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Parallel to the lease liability, the ROU asset is recognized at cost on the commencement date. Cost comprises the initial lease liability plus any initial direct costs incurred, less any lease incentives received from the lessor, plus the present value of any estimated dismantling or restoration obligations under IAS 37. The engine decouples the ROU asset from the liability — they can and often do differ.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Initial Direct Costs (IDC) capitalized into ROU asset cost</li>
              <li>Lease incentives received reduce the ROU asset automatically</li>
              <li>PV of IAS 37 dismantling provision added at Day 1</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <TrendingDown className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">ROU Asset Depreciation</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              The Right-of-Use asset is depreciated on a straight-line basis from the commencement date. The depreciation period is typically the lease term. However, if the lessee is reasonably certain to exercise a purchase option, or if ownership transfers at the end of the lease term, IFRS 16 requires depreciation over the useful economic life of the underlying asset instead. The engine handles both cases.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Depreciation over lease term as the default rule</li>
              <li>Useful economic life override when purchase option exists</li>
              <li>Ownership transfer checkbox triggers the life override automatically</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <RefreshCw className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Lease Modification Engine</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Lease modifications are the most technically demanding area of IFRS 16. A modification is any change in scope or consideration that was not part of the original terms. The engine handles all six distinct modification types defined in the standard, including the advanced cascading sequence that combines a scope decrease with a simultaneous term extension and rate change — the scenario that defeats most spreadsheet models.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Scope decrease: proportionate write-off with P&L gain or loss</li>
              <li>CPI and index reassessments locked to original IBR per IFRS 16</li>
              <li>Mixed modification: Step 1 scope reduction then Step 2 remeasurement</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <FileText className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Financial Statement Disclosure Generator</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              IFRS 16 paragraph 53 requires quantitative disclosures in the notes to the financial statements. The engine reads from the underlying amortization schedule and generates the complete disclosure package for any reporting date you specify. The SOFP extract correctly splits the lease liability into current and non-current portions. The maturity analysis groups undiscounted future payments into the three mandatory time bands.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>SOFP: ROU asset (cost, accumulated depreciation, NBV) and liability split</li>
              <li>SOCI: interest expense, depreciation charge, and total cash outflow</li>
              <li>Maturity analysis: not later than 1 year, 1 to 5 years, later than 5 years</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <Download className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Excel Workpaper Export</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Every schedule, journal entry, modification summary, and disclosure extract exports to a professionally formatted Excel workbook in a single click. The workbook contains multiple worksheets covering every output the tool generates. All monetary figures use true Excel accounting format — numbers not text strings — so columns sum correctly and the workbook can be incorporated directly into audit working paper files.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Accounting number format `#,##0.00` on every monetary cell</li>
              <li>Auto-fitted column widths — no truncation, no ### errors</li>
              <li>Multiple worksheets: Liability, ROU, Journals, Modification, Disclosures</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            The most complete IFRS 16 lessee tool available — free
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            No account. No subscription. No data sent to any server. Calculate directly in your browser.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Open Lessee Calculator →
          </Link>
        </div>
      </div>
    </div>
  );
}

