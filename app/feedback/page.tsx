'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function FeedbackPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading feedback form…</p>}>
      <FeedbackForm />
    </Suspense>
  );
}
function FeedbackForm() {
  const topic = useSearchParams().get('topic');
  const category =
    topic === 'bug'
      ? 'Report a Bug'
      : topic === 'feature'
        ? 'Request a Feature'
        : topic === 'business'
          ? 'Business Inquiries'
          : 'Communicate Findings';
  const [selected, setSubject] = useState({ category, value: category });
  const subject = selected.category === category ? selected.value : category;
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, email, message }),
      });
      if (res.ok) {
        setStatus('success');
        setSubject({ category, value: category });
        setEmail('');
        setMessage('');
      } else {
        setStatus('error');
      }
    } catch (err) {
      setStatus('error');
    }
  };

  return (
    <div className="text-slate-900 dark:text-white" style={{ minHeight: '100vh' }}>
      <div className="px-6 md:px-12 py-4 border-b border-slate-200 dark:border-slate-200 dark:border-[var(--border-color)] text-[13px] text-slate-500 dark:text-slate-600 dark:text-[#8b949e]">
        <Link href="/" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
          Home
        </Link>
        {' › '} <span style={{ color: 'var(--text-primary, #ffffff)' }}>Feedback</span>
      </div>
      <div style={{ textAlign: 'center', padding: '64px 24px 48px' }}>
        <h1
          style={{
            fontSize: 'clamp(28px, 4vw, 42px)',
            fontWeight: '800',
            color: 'var(--text-primary, #ffffff)',
            marginBottom: '12px',
          }}
        >
          Submit Feedback
        </h1>
        <p
          style={{
            color: 'var(--text-secondary, #8b949e)',
            fontSize: '16px',
            maxWidth: '480px',
            margin: '0 auto',
            lineHeight: '1.6',
          }}
        >
          Let us know about any findings, request a feature, or report a bug. You can also reach me at{' '}
          <a
            href="mailto:mlkabrar3@gmail.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent)', textDecoration: 'underline' }}
          >
            mlkabrar3@gmail.com
          </a>
          .
        </p>
      </div>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 24px 80px' }}>
        <form
          onChange={() => {
            if (status !== 'loading') setStatus('idle');
          }}
          onSubmit={handleSubmit}
          style={{
            backgroundColor: 'var(--bg-secondary, #161b22)',
            border: '1px solid var(--border-color, #21262d)',
            borderRadius: '16px',
            padding: 'clamp(16px,5vw,40px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
          }}
        >
          <div>
            <label
              htmlFor="category"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-primary, #e6edf3)',
                marginBottom: '8px',
              }}
            >
              Subject (Category)
            </label>
            <select
              id="category"
              value={subject}
              onChange={(e) => setSubject({ category, value: e.target.value })}
              className="w-full bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[var(--input-border)] rounded-lg px-4 py-3 text-sm focus:outline-none"
            >
              <option
                className="bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3]"
                value="Communicate Findings"
              >
                Communicate Findings
              </option>
              <option
                className="bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3]"
                value="Request a Feature"
              >
                Request a Feature
              </option>
              <option
                className="bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3]"
                value="Report a Bug"
              >
                Report a Bug
              </option>
              <option
                className="bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3]"
                value="Business Inquiries"
              >
                Business Inquiries
              </option>
            </select>
          </div>
          <div>
            <label
              htmlFor="email"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-primary, #e6edf3)',
                marginBottom: '8px',
              }}
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="your@email.com"
              className="w-full bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[var(--input-border)] rounded-lg px-4 py-3 text-sm focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="message"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-primary, #e6edf3)',
                marginBottom: '8px',
              }}
            >
              Message / Complaint
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              maxLength={5000}
              rows={6}
              placeholder="Please provide details..."
              className="w-full bg-white dark:bg-[var(--input-fill)] text-slate-900 dark:text-[#e6edf3] border border-slate-200 dark:border-[var(--input-border)] rounded-lg px-4 py-3 text-sm focus:outline-none resize-y"
            ></textarea>
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className="bg-action text-black dark:text-white"
            style={{
              width: '100%',
              fontWeight: '700',
              fontSize: '15px',
              padding: '14px',
              borderRadius: '8px',
              border: 'none',
              cursor: status === 'loading' ? 'not-allowed' : 'pointer',
              opacity: status === 'loading' ? 0.7 : 1,
            }}
          >
            {status === 'loading'
              ? 'Sending...'
              : status === 'success'
                ? 'Feedback Sent!'
                : status === 'error'
                  ? 'Error. Try again.'
                  : 'Submit Feedback'}
          </button>
          {status === 'error' && (
            <p role="alert">Delivery failed. Please check your details or email us directly.</p>
          )}
          {status === 'success' && <p role="status">Thanks. Your feedback was sent.</p>}
        </form>
      </div>
    </div>
  );
}
