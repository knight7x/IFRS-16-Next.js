'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function FeedbackPage() {
  const [subject, setSubject] = useState('Communicate Findings');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, email, message }),
      });
      if (res.ok) {
        setStatus("success");
        setSubject("Communicate Findings");
        setEmail("");
        setMessage("");
      } else {
        setStatus("error");
      }
    } catch (err) {
      setStatus("error");
    }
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
          Let us know about any findings, request a feature, or report a bug. You can also reach me at <a href="https://mail.google.com/mail/?view=cm&fs=1&to=mlkabrar3@gmail.com" target="_blank" rel="noopener noreferrer" style={{ color: '#00C2D4', textDecoration: 'underline' }}>mlkabrar3@gmail.com</a>.
        </p>
      </div>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 24px 80px' }}>
        <form onSubmit={handleSubmit} style={{ backgroundColor: "var(--bg-secondary, #161b22)", border: "1px solid var(--border-color, #21262d)", borderRadius: '16px', padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Subject (Category)</label>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[#30363d] rounded-lg px-4 py-3 text-sm focus:outline-none" style={{ colorScheme: 'dark' }}>
              <option className="bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3]" value="Communicate Findings">Communicate Findings</option>
              <option className="bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3]" value="Request a Feature">Request a Feature</option>
              <option className="bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3]" value="Report a Bug">Report a Bug</option>
              <option className="bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3]" value="Business Inquiries">Business Inquiries</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Email Address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="your@email.com" className="w-full bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[#30363d] rounded-lg px-4 py-3 text-sm focus:outline-none" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: "var(--text-primary, #e6edf3)", marginBottom: '8px' }}>Message / Complaint</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={6} placeholder="Please provide details..." className="w-full bg-white dark:bg-[#0d1117] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[#30363d] rounded-lg px-4 py-3 text-sm focus:outline-none resize-y"></textarea>
          </div>
          <button type="submit" disabled={status === 'loading'} style={{ width: '100%', backgroundColor: '#00C2D4', color: '#000000', fontWeight: '700', fontSize: '15px', padding: '14px', borderRadius: '8px', border: 'none', cursor: status === 'loading' ? 'not-allowed' : 'pointer', opacity: status === 'loading' ? 0.7 : 1 }}>
            {status === 'loading' ? 'Sending...' : status === 'success' ? 'Feedback Sent!' : status === 'error' ? 'Error. Try again.' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  );
}
