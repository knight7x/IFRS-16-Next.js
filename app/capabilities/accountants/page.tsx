import React from 'react';
import Link from 'next/link';
import { Zap, FileText, RefreshCw, BarChart3, Download, Layers } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 for Accountants | Automate Lease Schedules & Month-End Close | LeaseAccounting.software',
  description: 'Automate IFRS 16 lease liability amortization, ROU depreciation, and disclosure notes. Export audit-ready Excel workpapers. Handle modifications without rebuilding spreadsheets.'
};

export default function AccountantsPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Capabilities</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>For Accountants</span>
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
          Finance & Accounting Teams
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Automate Your IFRS 16 Month-End Close
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          Every month your team manually updates spreadsheets, recalculates interest on each lease, extracts disclosure numbers by hand, and hopes no one made a data entry error. There is a better way. Input your lease once. The engine generates the complete schedule for the entire lease term — amortization, depreciation, journal entries, and disclosures — and exports everything to a formatted workpaper in one click.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>&lt; 60s</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Complete Schedule Generated</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>1-click</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Excel Export</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Auto</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Disclosure Extraction</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>6</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Modification Types</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Zap className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Instant Amortization Schedules</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Input your lease parameters once and receive a complete amortization schedule for the entire lease term. Every period shows the date in DD-MMM-YYYY format, opening balance, interest expense at the effective rate, lease payment, and closing balance. Monthly leases over five years produce 60 rows. Annual leases produce a clean 5-row table. The final period is automatically corrected to close to exactly zero — no floating point residuals that need manual adjustment.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Complete schedule generated for the full lease term at once</li>
              <li style={{ marginBottom: '8px' }}>Monthly, quarterly, or annual frequency with exact calendar dates</li>
              <li>Final period hardcoded to zero regardless of floating point drift</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <FileText className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Month-End Journal Entries</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Every debit and credit needed for your monthly close is generated automatically, dated, and narrated. The journal entry view organizes entries chronologically from commencement through termination. For each period you receive the interest accrual entry and the lease payment entry separately. Depreciation entries are included with the correct amount per period. Copy the entries directly into your ERP or accounting system.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Interest accrual: Dr Interest Expense / Cr Lease Liability per period</li>
              <li style={{ marginBottom: '8px' }}>Payment: Dr Lease Liability / Cr Cash per period</li>
              <li>Depreciation: Dr Depreciation Expense / Cr Accumulated Depreciation</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <RefreshCw className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Mid-Term Modifications Without Rebuilding</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              When a lease is renegotiated mid-term — a new payment amount, an extended term, a rate change — a spreadsheet model typically needs to be rebuilt from scratch. The engine handles all six IFRS 16 modification types without requiring you to restart. Enter the modification date and new parameters. The engine calculates the balance at the modification date, applies the correct IFRS 16 treatment, generates the modification journal entries, and produces the post-modification schedule automatically.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Six modification types including CPI, floating rate, and term changes</li>
              <li style={{ marginBottom: '8px' }}>Balance at modification date calculated from original schedule automatically</li>
              <li>Modification journal entries and new post-modification schedule generated</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <BarChart3 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Disclosure Package for Financial Statements</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Producing the lease-related notes for financial statements is time-consuming when done manually. The engine reads from the underlying schedule and generates the complete IFRS 16 quantitative disclosure package. Set your reporting date and receive the SOFP extract with correctly split current and non-current liability amounts, the SOCI figures for the reporting period, and the maturity analysis formatted to IFRS 16 requirements — all ready to copy into the notes.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>SOFP: lease liability correctly split into current and non-current portions</li>
              <li style={{ marginBottom: '8px' }}>SOCI: interest expense and depreciation for the reporting period</li>
              <li>Maturity analysis: undiscounted payments in three time bands</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Download className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Audit-Ready Excel Workpaper</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              The Excel export is structured to satisfy auditors without requiring additional formatting. The workbook contains separate worksheets for every output: lease liability schedule, ROU asset schedule, journal entries register, modification summary, and disclosure extracts. All monetary values are formatted in accounting number format with comma separators. Column widths are set automatically so no cell content is cut off.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Structured workbook with one worksheet per output type</li>
              <li style={{ marginBottom: '8px' }}>True accounting format: #,##0.00 not text strings</li>
              <li>Auto-fitted columns: no truncation, no ### Excel errors</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Layers className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Advanced Day-1 Parameters</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Real-world leases are more complex than the textbook model. The engine handles all components that affect the initial ROU asset cost: initial direct costs incurred to obtain the lease, lease incentives received from the lessor that reduce the cost, and the present value of any estimated dismantling or restoration obligations under IAS 37. Each component generates its own Day 1 journal entry.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>IDC: capitalized to ROU asset with separate journal entry on Day 1</li>
              <li style={{ marginBottom: '8px' }}>Lease incentives: reduce ROU asset cost, Dr Cash / Cr ROU Asset</li>
              <li>Dismantling provision: Dr ROU Asset / Cr Provision for Restoration (IAS 37)</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Close faster. Report with confidence.
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            One tool for all your IFRS 16 calculation and reporting needs. Free. No installation.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Access Workspace →
          </Link>
        </div>
      </div>
    </div>
  );
}
