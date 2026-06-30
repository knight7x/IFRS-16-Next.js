import React from 'react';
import Link from 'next/link';
import { ArrowRightLeft, Percent, Scale, TrendingUp, Handshake, ShieldAlert } from 'lucide-react';

export const metadata = {
  title: 'IFRS 16 Sale and Leaseback Calculator | LeaseAccounting.software',
  description: 'Calculate gain/loss on sale, ROU asset proportioning, and handle off-market pricing (above or below fair value) for sale and leaseback transactions under IFRS 16.'
};

export default function SaleAndLeasebackPage() {
  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      {/* Breadcrumb */}
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        <span>Solutions</span>{' › '}
        <span style={{ color: "var(--text-primary, #ffffff)" }}>Sale & Leaseback</span>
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
          Sale & Leaseback Accounting
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", lineHeight: '1.15', marginBottom: '20px', letterSpacing: '-0.02em' }}>
          Calculate the Retained ROU Asset and True Gain on Sale
        </h1>
        <p style={{ fontSize: '18px', color: "var(--text-secondary, #8b949e)", lineHeight: '1.7', maxWidth: '750px', margin: '0 auto 40px' }}>
          IFRS 16 fundamentally changes sale and leaseback accounting. You can no longer recognize the full gain on sale. The engine automatically proportions the ROU asset to reflect the rights retained, calculates the restricted gain, and handles both below-market and above-market financing adjustments.
        </p>

        {/* Stats Bar */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginBottom: '40px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>100%</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Proportioning Accuracy</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Auto</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Off-Market Adjustments</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>IFRS 15</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sale Criteria Tested</div>
          </div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: "var(--text-primary, #ffffff)" }}>Day 1</div>
            <div style={{ fontSize: '13px', color: "var(--text-secondary, #8b949e)", textTransform: 'uppercase', letterSpacing: '0.05em' }}>Journal Entries</div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <Handshake className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Is it actually a sale? (IFRS 15)</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Before applying sale and leaseback accounting, the transaction must qualify as a sale under IFRS 15 Revenue from Contracts with Customers. If control of the underlying asset does not pass to the buyer-lessor, the transaction is a financing arrangement (a failed sale). The engine distinguishes between successful sales requiring proportioning and failed sales requiring financial liability accounting.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Tests control transfer per IFRS 15 performance obligation rules</li>
              <li>Failed sales bypass leaseback math and go straight to IFRS 9</li>
              <li>Successful sales proceed to the proportioning calculation</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <Percent className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">ROU Asset Proportioning (Rights Retained)</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Under IFRS 16, a seller-lessee does not recognize the full ROU asset or the full gain on sale. The ROU asset is measured at the proportion of the previous carrying amount that relates to the rights retained by the seller-lessee. The math requires calculating the ratio of the discounted lease payments to the fair value of the asset, then applying that ratio to the carrying amount.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>ROU Asset = (Carrying Amount × Discounted Lease Payments) ÷ Fair Value</li>
              <li>Ensures gain is only recognized on the rights transferred</li>
              <li>Eliminates manual spreadsheet errors in the proportioning formula</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <TrendingUp className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Gain/Loss Recognition</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Because the ROU asset only reflects the rights retained, the gain or loss recognized on Day 1 only reflects the rights transferred to the buyer-lessor. The engine calculates the total implied gain (Fair Value minus Carrying Amount), then restricts the recognized gain to the proportion of the asset actually relinquished.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Total Gain = Fair Value − Carrying Amount</li>
              <li>Recognized Gain = Total Gain × (1 − (Discounted Payments ÷ Fair Value))</li>
              <li>Generates the Day 1 journal entry balancing cash, asset, liability, ROU, and gain</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <Scale className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Off-Market Pricing (Above or Below FV)</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              If the sale price is not equal to the fair value of the asset, or if lease payments are not at market rates, IFRS 16 requires an adjustment. The engine determines the most readily determinable variance (price vs fair value OR PV of payments vs PV of market payments) and adjusts the math.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Below Market: Shortfall treated as a prepayment of lease payments</li>
              <li>Above Market: Excess treated as additional financing provided by buyer</li>
              <li>Adjusted payments are then used in the ROU proportioning formula</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <ShieldAlert className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Variable Payments & SLB</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Following the IFRS Interpretations Committee (IFRIC) agenda decision, when a sale and leaseback includes variable lease payments, the seller-lessee must measure the lease liability in a way that ensures no gain or loss is recognized on the retained rights. The engine supports the expected payment approach for variable SLB transactions.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Complies with recent IFRS 16 amendments on lease liability in SLB</li>
              <li>Prevents Day 2 gain recognition on retained rights</li>
              <li>Handles index-linked and revenue-linked SLB models</li>
            </ul>
          </div>

          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-8">
            <ArrowRightLeft className="w-8 h-8 text-[#00C2D4] mb-4" />
            <h3 className="text-lg font-bold text-slate-100 mb-3">Buyer-Lessor Accounting</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              While the complexity is heavily weighted toward the seller-lessee, the engine also generates the entries for the buyer-lessor. If it is a sale, the buyer accounts for the asset purchase under IAS 16 and the lease under IFRS 16 lessor rules. If it is a failed sale, the buyer accounts for the cash paid as a financial asset under IFRS 9.
            </p>
            <ul className="text-sm text-slate-300 leading-relaxed pl-5 m-0 list-disc space-y-2">
              <li>Generates buyer-lessor operating or finance lease schedules</li>
              <li>Failed sale: Generates IFRS 9 financial asset amortized cost schedule</li>
              <li>Ensures symmetry in transaction testing</li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{ backgroundColor: "var(--bg-secondary, #161b22)", borderTop: "1px solid var(--border-color, #21262d)", padding: '64px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', color: "var(--text-primary, #ffffff)", marginBottom: '16px' }}>
            Stop guessing the ROU proportion.
          </h2>
          <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', lineHeight: '1.7', marginBottom: '32px' }}>
            Input the carrying amount, fair value, sale price, and lease terms. The engine handles the proportioning, the off-market adjustments, and the Day 1 journals.
          </p>
          <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 40px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
            Calculate Sale & Leaseback →
          </Link>
        </div>
      </div>
    </div>
  );
}
