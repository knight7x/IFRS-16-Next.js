const fs = require('fs');
const path = require('path');

function createDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getTemplate(title, breadcrumbs, heroTitle, heroSub, isFeedback = false) {
  if (isFeedback) {
    return `import React from 'react';
import Link from 'next/link';

export default function FeedbackPage() {
  return (
    <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', color: '#ffffff' }}>
      <div style={{ padding: '16px 48px', borderBottom: '1px solid #21262d', fontSize: '13px', color: '#8b949e' }}>
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '} <span style={{ color: '#ffffff' }}>Feedback</span>
      </div>
      <div style={{ textAlign: 'center', padding: '64px 24px 48px' }}>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: '800', color: '#ffffff', marginBottom: '12px' }}>
          Submit Feedback
        </h1>
        <p style={{ color: '#8b949e', fontSize: '16px', maxWidth: '480px', margin: '0 auto', lineHeight: '1.6' }}>
          Let us know about any findings, request a feature, or report a bug.
        </p>
      </div>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 24px 80px' }}>
        <form style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '16px', padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#e6edf3', marginBottom: '8px' }}>Subject (Category)</label>
            <select style={{ width: '100%', backgroundColor: '#0d1117', border: '1px solid #30363d', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: '#e6edf3', outline: 'none' }}>
              <option value="findings">Communicate Findings</option>
              <option value="feature">Request a Feature</option>
              <option value="bug">Report a Bug</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#e6edf3', marginBottom: '8px' }}>Email Address</label>
            <input type="email" placeholder="your@email.com" style={{ width: '100%', backgroundColor: '#0d1117', border: '1px solid #30363d', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: '#e6edf3', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#e6edf3', marginBottom: '8px' }}>Message / Complaint</label>
            <textarea rows="6" placeholder="Please provide details..." style={{ width: '100%', backgroundColor: '#0d1117', border: '1px solid #30363d', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: '#e6edf3', outline: 'none', resize: 'vertical' }}></textarea>
          </div>
          <button type="button" style={{ width: '100%', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', fontSize: '15px', padding: '14px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>
            Submit Feedback
          </button>
        </form>
      </div>
    </div>
  );
}
`;
  }

  return `import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: '${title} | LeaseAccounting.software',
  description: '${heroSub}'
};

export default function Page() {
  return (
    <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', color: '#ffffff' }}>
      <div style={{ padding: '16px 48px', borderBottom: '1px solid #21262d', fontSize: '13px', color: '#8b949e' }}>
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '}
        ${breadcrumbs.map((b, i) => i === breadcrumbs.length - 1 ? 
          `<span style={{ color: '#ffffff' }}>${b}</span>` : 
          `<span>${b}</span>{' › '}`).join('\n        ')}
      </div>
      <div style={{ textAlign: 'center', padding: '80px 24px 60px', maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: '800', color: '#ffffff', lineHeight: '1.15', marginBottom: '20px' }}>
          ${heroTitle}
        </h1>
        <p style={{ fontSize: '18px', color: '#8b949e', lineHeight: '1.7', maxWidth: '600px', margin: '0 auto 40px' }}>
          ${heroSub}
        </p>
        <Link href="/" style={{ display: 'inline-block', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', padding: '14px 36px', borderRadius: '8px', textDecoration: 'none', fontSize: '15px' }}>
          Go to App →
        </Link>
      </div>
      
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '64px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        {[
          { title: 'Core Feature', desc: 'Detailed explanation of this specific offering and how it provides value.' },
          { title: 'Data Integrity', desc: 'Secure, reliable processing ensuring accurate and compliant results.' },
          { title: 'Seamless Workflow', desc: 'Integrate directly into your existing processes with minimal friction.' }
        ].map(card => (
          <div key={card.title} style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '12px', padding: '28px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#ffffff', marginBottom: '10px' }}>{card.title}</h3>
            <p style={{ fontSize: '14px', color: '#8b949e', lineHeight: '1.65' }}>{card.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
}

const pages = [
  { path: 'app/solutions/lessee/page.tsx', title: 'IFRS 16 Lessee', breadcrumbs: ['Solutions', 'Lessee'], heroTitle: 'Lessee Accounting', heroSub: 'Automate your ROU Asset & Liability Schedules.' },
  { path: 'app/solutions/lessor/page.tsx', title: 'IFRS 16 Lessor', breadcrumbs: ['Solutions', 'Lessor'], heroTitle: 'Lessor Accounting', heroSub: 'Finance & Operating Leases compliance simplified.' },
  { path: 'app/solutions/sale-and-leaseback/page.tsx', title: 'Sale & Leaseback', breadcrumbs: ['Solutions', 'Sale & Leaseback'], heroTitle: 'Sale & Leaseback Transactions', heroSub: 'Disposal & Rights Retained accounting under IFRS 16.' },
  
  { path: 'app/capabilities/students/page.tsx', title: 'For Students', breadcrumbs: ['Capabilities', 'Students'], heroTitle: 'Exam Prep for Students', heroSub: 'Master IFRS 16 lease accounting scenarios.' },
  { path: 'app/capabilities/auditors/page.tsx', title: 'For Auditors', breadcrumbs: ['Capabilities', 'Auditors'], heroTitle: 'Audit-Ready Calculations', heroSub: 'Generate immutable journal entries and verify compliance.' },
  { path: 'app/capabilities/accountants/page.tsx', title: 'For Accountants', breadcrumbs: ['Capabilities', 'Accountants'], heroTitle: 'Automated Amortization', heroSub: 'Ditch spreadsheets for monthly close and reporting.' },
  { path: 'app/capabilities/banks/page.tsx', title: 'For Banks', breadcrumbs: ['Capabilities', 'Banks'], heroTitle: 'Portfolio Compliance', heroSub: 'Secure infrastructure for financial institutions.' },

  { path: 'app/resources/documentation/page.tsx', title: 'Documentation', breadcrumbs: ['Resources', 'Documentation'], heroTitle: 'Engine Documentation', heroSub: 'Learn how our calculation engine works under the hood.' },
  { path: 'app/resources/standards-guide/page.tsx', title: 'Standards Guide', breadcrumbs: ['Resources', 'Standards Guide'], heroTitle: 'IFRS 16 Standards Guide', heroSub: 'A breakdown of the IFRS 16 framework and rules.' },

  { path: 'app/about/architect/page.tsx', title: 'The Architect', breadcrumbs: ['About', 'The Architect'], heroTitle: 'Built by a CA Finalist', heroSub: 'Designed with practical accounting experience and precision.' },
  { path: 'app/about/support/page.tsx', title: 'Contact Support', breadcrumbs: ['About', 'Support'], heroTitle: 'Contact Support', heroSub: 'Get in touch for direct support, enterprise queries, or general feedback.' },
];

pages.forEach(p => {
  createDir(path.dirname(p.path));
  fs.writeFileSync(p.path, getTemplate(p.title, p.breadcrumbs, p.heroTitle, p.heroSub, false));
});

// Feedback page
createDir('app/feedback');
fs.writeFileSync('app/feedback/page.tsx', getTemplate('', [], '', '', true));

console.log('Pages generated successfully.');
