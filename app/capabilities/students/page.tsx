import React from 'react';
import Link from 'next/link';
import { BookOpen, Target, PenTool, RefreshCw, Scale, BarChart3 } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 for CA & ACCA Students | Exam Preparation Calculator | LeaseAccounting.software',
  description: 'Practice IFRS 16 exam questions for CA Final (ICAP CFAP), ACCA, and CPA. Input any lease scenario and see the complete worked solution including journal entries, modifications, and disclosure notes.'
};

export default function StudentsPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Capabilities</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>For Students</span>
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
          CA & ACCA Exam Preparation
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Master IFRS 16 Before Your Exam
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          Every IFRS 16 topic that appears in CA Final and ACCA examinations — worked live in front of you. Input your exam question parameters and receive the complete worked solution: amortization schedule, journal entries for every period, modification cascades, sale and leaseback entries, and disclosure note extracts. Understand every step. Not just the final number.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>CFAP</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>ICAP CA Final Standard</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>ACCA P2</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Relevant Examination</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>6</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Modification Types Covered</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Free</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>No Subscription Needed</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <BookOpen className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Exam Question Solver</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Take any past paper question or practice scenario and input the lease parameters directly into the calculator. The engine produces exactly what an examiner expects to see: a properly formatted amortization schedule with the correct advance or arrears timing, interest computed at the effective rate, and a final period that closes precisely to zero with no floating point errors. Compare your manual workings against the output to identify exactly where you went wrong.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Handles any payment frequency from the exam: monthly, quarterly, or annual</li>
              <li style={{ marginBottom: '8px' }}>In advance and in arrears timing modelled with different interest formulas</li>
              <li>PV calculation verified against standard annuity factor tables</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Target className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>ICAP CFAP & ACCA Alignment</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              The tool is built specifically around the question formats and marking schemes used by ICAP in CFAP-1 and ACCA in Strategic Professional exams. Nasir Abbas FCA and Zubair Saleem's notes were used as the technical reference throughout development. The output format — with opening balance, interest, payment, and closing balance in four columns — matches what examiners produce in model answers and what markers look for in student papers.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Output format mirrors ICAP and ACCA model answer layouts</li>
              <li style={{ marginBottom: '8px' }}>Past paper scenarios tested and verified against published solutions</li>
              <li>Covers all examiner-favourite topics: modifications, S&LB, reassessments</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <PenTool className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Journal Entry Practice</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              The hardest part of IFRS 16 exam questions is writing the correct journal entries — knowing whether to debit the ROU asset or the lease liability, and which amount goes where. The engine generates every journal entry for the entire lease term, dated by period, with correct narrations. Day 1 commencement entries, period interest accruals, lease payments, depreciation charges, modification cascade entries — all shown in proper debit/credit format.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Day 1: Dr ROU Asset, Cr Lease Liability with full workings shown</li>
              <li style={{ marginBottom: '8px' }}>Period entries: interest accrual and payment entries separately dated</li>
              <li>Modification entries: Step 1 scope reduction and Step 2 remeasurement</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <RefreshCw className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Modification & Reassessment Scenarios</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Lease modifications and reassessments are consistently the highest-mark and lowest-scoring topics in IFRS 16 examinations. Students struggle because each type uses a different discount rate rule. The engine handles all six types and clearly shows which discount rate applies in each case — the original IBR for CPI and GRV changes, and a revised IBR for term changes and floating rate changes. The complex cascading mixed modification is fully solved.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>CPI and index change: remeasure at original IBR — no new rate</li>
              <li style={{ marginBottom: '8px' }}>Term or purchase option change: revised IBR required</li>
              <li>Mixed modification: Step 1 scope P&L entry then Step 2 remeasurement</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <Scale className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Sale & Leaseback Practice</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Sale and leaseback is the topic most students avoid because the three scenarios are genuinely confusing. Working through it manually with exam time pressure leads to errors in the ROU asset calculation. The engine shows the classification, the exact ROU formula used, the gain or loss calculation, and the complete set of Day 1 journal entries for all three scenarios — fair market terms, above market, and below market — so you can see the pattern clearly.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>Automatic classification based on sale price versus fair value</li>
              <li style={{ marginBottom: '8px' }}>ROU asset formula shown with workings: PV × NBV ÷ FV</li>
              <li>Gain or loss calculation restricted to rights transferred</li>
            </ul>
          </div>

          <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '12px', padding: '32px' }}>
            <BarChart3 className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>Disclosure Note Generation</h3>
            <p style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', marginBottom: '16px' }}>
              Exam questions increasingly ask for disclosure note extracts rather than just schedules. The engine generates the complete SOFP extract with correct current and non-current liability split, the SOCI extract showing interest and depreciation for the reporting period, and the maturity analysis of undiscounted future payments in the three mandatory IFRS 16 time bands. Set any reporting date and the numbers are extracted automatically from the schedule.
            </p>
            <ul style={{ fontSize: '14px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.65', paddingLeft: '20px', margin: 0 }}>
              <li style={{ marginBottom: '8px' }}>SOFP: current and non-current lease liability split from schedule</li>
              <li style={{ marginBottom: '8px' }}>Maturity analysis: undiscounted payments by time band with finance charge</li>
              <li>ROU asset movement note: cost, accumulated depreciation, NBV movement</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Solve your next exam question right now
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            Free. No registration. Works on any device including mobile during study sessions.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Open Calculator →
          </Link>
        </div>
      </div>
    </div>
  );
}
