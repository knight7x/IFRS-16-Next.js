import React from 'react';
import Link from 'next/link';
import { Search, ClipboardList, BarChart3, RefreshCw, Scale, Download } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 Audit Tool | Verify Lease Calculations & Disclosures | LeaseAccounting.software',
  description: 'Independent verification of client IFRS 16 lease calculations. Re-run amortization schedules, verify modification accounting, check disclosure completeness, and export audit workpapers.'
};

export default function AuditorsPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Capabilities</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>For Auditors</span>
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
          Audit & Assurance
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Audit-Ready IFRS 16 Compliance Verification
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          Eliminate spreadsheet risk from your IFRS 16 audit procedures. Re-run client lease calculations independently, verify modification accounting step by step, check disclosure completeness against IFRS 16 paragraph 53 requirements, and export a fully formatted Excel workpaper package — all without installing software or relying on client-provided models.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>100%</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>IFRS 16 Compliant</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>6</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Modification Types Verified</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Para 53</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Full Disclosure Check</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>1-click</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Workpaper Export</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Search className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Independent Calculation Verification</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              One of the primary audit procedures for lease liabilities is independent recalculation. Input the client's lease parameters — term, payment, IBR, commencement date, payment timing, and frequency — and compare the engine's output against the client's schedule. Discrepancies in opening balance, interest charge, or closing balance in any period are immediately visible. The engine's math is verified against ICAP CA Final model answers and IFRS 16 technical guidance.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Re-run any client lease from original parameters</li>
              <li style={{ marginBottom: '8px' }}>Period-by-period comparison to isolate discrepancies</li>
              <li>Flags common errors: wrong IBR, incorrect timing, rounding methodology</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <ClipboardList className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Complete Audit Trail</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Every calculation output includes a complete documented trail. The amortization schedule shows every input variable and every computed value for every period. Journal entries are dated, narrated, and organized chronologically from commencement through termination. Modification summaries show the pre-modification balance, the Step 1 adjustment, the Step 2 adjustment, and the post-modification opening balance in one consolidated view.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Dated journal entries from Day 1 through final period</li>
              <li style={{ marginBottom: '8px' }}>Modification summary: balance at mod date, new PV, adjustment, gain or loss</li>
              <li>ROU asset movement note with cost, accumulated depreciation, and NBV</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <BarChart3 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Disclosure Completeness Check</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              IFRS 16 paragraph 53 sets out specific quantitative disclosures that must appear in the notes. Many entities omit items or present them incorrectly. The engine generates the full disclosure package — SOFP extract with current/non-current split, SOCI extract with interest expense and depreciation, cash flow note, maturity analysis with undiscounted payments in three time bands, and the ROU asset movement note — allowing you to verify completeness against the client's financial statements.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>SOFP extract: ROU asset NBV and lease liability current/non-current split</li>
              <li style={{ marginBottom: '8px' }}>Maturity analysis: undiscounted payments in three mandatory time bands</li>
              <li>ROU movement note: cost, additions, disposals, accumulated depreciation</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <RefreshCw className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Modification Accounting Verification</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Lease modifications are a high-risk area because the accounting depends on the type of modification, and different types require different discount rates. The engine executes all six modification types including the most complex: the cascading mixed modification that combines a scope decrease (with P&L gain or loss recognition) followed by remeasurement at a revised IBR. Every step is shown separately with the journal entry and the resulting balance.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Scope decrease: verify proportionate write-off and gain or loss calculation</li>
              <li style={{ marginBottom: '8px' }}>Rate changes: verify whether original or revised IBR was correctly applied</li>
              <li>Mixed modification: verify Step 1 scope P&L then Step 2 remeasurement order</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Scale className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Sale & Leaseback Verification</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Sale and leaseback transactions require assessment under IFRS 15 first, then classification of the terms as fair market, above market, or below market. Each scenario produces different accounting entries. The engine classifies the transaction based on the input parameters and generates the correct Day 1 entries, allowing auditors to verify whether the client has applied the correct scenario and used the correct ROU asset formula.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Verify IFRS 15 sale assessment has been applied correctly</li>
              <li style={{ marginBottom: '8px' }}>Verify ROU asset formula: PV × NBV ÷ FV for fair market terms</li>
              <li>Verify financial liability separation for above market element</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Download className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Excel Workpaper Package</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Export a fully formatted Excel workbook containing every output the engine produces. The workbook is structured to attach directly to your audit working paper file. All monetary figures are formatted as true Excel numbers in accounting format — not text strings — so columns sum correctly. Column widths are auto-fitted so no content is truncated. The file can be saved, annotated, and filed as documentary evidence of the recalculation procedure.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Multiple worksheets: liability, ROU, journals, modification, disclosures</li>
              <li style={{ marginBottom: '8px' }}>Accounting format with comma separators on every monetary cell</li>
              <li>True Excel numbers — cells can be summed and verified independently</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Independent recalculation in 60 seconds
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            No installation. No account. Runs entirely in your browser on any device.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Access the Verification Tool →
          </Link>
        </div>
      </div>
    </div>
  );
}
