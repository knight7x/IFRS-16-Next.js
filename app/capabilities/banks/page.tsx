import React from 'react';
import Link from 'next/link';
import { Building2, GitMerge, PieChart, FileSpreadsheet } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 for Branch Networks | Banking Lease Portfolios | LeaseAccounting.software',
  description: 'Manage IFRS 16 compliance across extensive retail branch networks. Standardize calculation logic for lease modifications, closures, and disclosures portfolio-wide.'
};

export default function BanksPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Capabilities</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>For Banks</span>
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
          Banking & Financial Institutions
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Portfolio-Wide Lease Compliance, Managed Lease by Lease
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          Retail banks face a specific IFRS 16 challenge: high volumes of branch leases subject to constant renegotiation, partial surrenders, and term changes. Standardize your calculation methodology across the entire network. Ensure every branch modification follows the exact same cascading logic, and consolidate lease-level data into accurate portfolio-wide disclosures.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>100%</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Standardized Logic</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Any</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Portfolio Size</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Para 53</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Disclosure Ready</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Building2 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Lease-Level Consistency at Scale</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              When managing hundreds of branch leases, spreadsheet-based systems inevitably suffer from formula drift as individual files are patched and adjusted over time. The engine applies the exact same calculation logic to every lease uniformly. Whether you are generating the schedule for a flagship headquarters or a suburban ATM kiosk, the mathematics for discounting, interest accrual, and depreciation remain structurally identical.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Eliminate formula drift across large retail branch portfolios</li>
              <li style={{ marginBottom: '8px' }}>Uniform discounting and amortization math for every contract</li>
              <li>Reliable foundation for downstream regulatory capital reporting</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <GitMerge className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Branch Network Modification Handling</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Branch networks are not static. Retail space is frequently rationalized, resulting in partial space surrenders (scope decreases) or negotiated rent concessions. The engine handles these complex mid-term modifications automatically. Enter the modification date and the new parameters; the engine calculates the proportionate ROU write-off, recognizes the resulting P&L gain or loss, and remeasures the remaining liability at the revised IBR.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Scope decreases: calculate partial ROU write-offs and P&L impacts automatically</li>
              <li style={{ marginBottom: '8px' }}>Term extensions: remeasure liabilities seamlessly upon option exercise</li>
              <li>Maintain an unbroken audit trail for every branch renegotiation</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <PieChart className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Consolidated Disclosure Generation</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Consolidating disclosure data across hundreds of individual branch schedules is a significant reporting bottleneck. Because every lease is processed through the same engine, generating portfolio-level disclosures becomes a matter of simple aggregation. The engine produces the precise figures required for the IFRS 16 maturity analysis (undiscounted cash flows in time bands) and the ROU asset movement table.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Standardized data structure enables seamless portfolio aggregation</li>
              <li style={{ marginBottom: '8px' }}>Generate maturity analyses with standardized time bands</li>
              <li>Extract consistent ROU asset movement data for the entire network</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <FileSpreadsheet className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Audit-Ready Lease-Level Workpapers</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              When auditors select a sample of branch leases for substantive testing, you need documentation that is both comprehensive and consistently formatted. The engine exports a multi-worksheet Excel file for any lease in the portfolio. Every export follows the exact same structure: liability schedule, ROU depreciation, journal entries, and modification summaries, all formatted with standard accounting numbers.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>1-click export of complete lease-level documentation</li>
              <li style={{ marginBottom: '8px' }}>Identical workbook structure for every lease in the sample</li>
              <li>Fully transparent calculations ready for independent audit verification</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Standardize your branch network accounting.
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            Consistent calculation logic. Audit-ready outputs. Built for complex lease portfolios.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Access the Engine →
          </Link>
        </div>
      </div>
    </div>
  );
}
