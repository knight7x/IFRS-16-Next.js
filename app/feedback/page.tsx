'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function FeedbackPage() {
  const [category, setCategory] = useState('findings');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Feedback: ${category.charAt(0).toUpperCase() + category.slice(1)}`);
    const body = encodeURIComponent(`From: ${email}\n\nMessage:\n${message}`);
    window.location.href = `mailto:mlkabrar3@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: "100vh" }}>
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[#21262d] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: '#00C2D4', textDecoration: 'none' }}>Home</Link>
        {' › '} <span style={{ color: "var(--text-primary, #ffffff)" }}>Feedback</span>
      </div>
      <div style={{ textAlign: 'center', padding: '64px 24px 48px' }}>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: '800', color: "var(--text-primary, #ffffff)", marginBottom: '12px' }}>
          Submit Feedback
        </h1>
        <p style={{ color: "var(--text-secondary, #8b949e)", fontSize: '16px', maxWidth: '480px', margin: '0 auto', lineHeight: '1.6' }}>
          Let us know about any findings, request a feature, or report a bug.
        </p>
      </div>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 24px 80px' }}>
        <form onSubmit={handleSubmit} style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '16px', padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Subject (Category)</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', backgroundColor: "var(--bg-primary, #0d1117)", border: "1px solid var(--border-color, #30363d)", borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: "var(--text-primary, #e6edf3)", outline: 'none' }}>
              <option value="findings">Communicate Findings</option>
              <option value="feature">Request a Feature</option>
              <option value="bug">Report a Bug</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Email Address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="your@email.com" style={{ width: '100%', backgroundColor: "var(--bg-primary, #0d1117)", border: "1px solid var(--border-color, #30363d)", borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: "var(--text-primary, #e6edf3)", outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Message / Complaint</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={6} placeholder="Please provide details..." style={{ width: '100%', backgroundColor: "var(--bg-primary, #0d1117)", border: "1px solid var(--border-color, #30363d)", borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: "var(--text-primary, #e6edf3)", outline: 'none', resize: 'vertical' }}></textarea>
          </div>
          <button type="submit" style={{ width: '100%', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', fontSize: '15px', padding: '14px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>
            Submit Feedback
          </button>
        </form>
      </div>
    </div>
  );
}
