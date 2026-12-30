'use client';

import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, NotebookPen, Send } from 'lucide-react';
import { ContactEmail } from '@/components/SitePage';
import MessageField from '@/components/MessageField';
import { feedbackTopics } from '@/lib/feedbackTopics';

export default function FeedbackForm() {
  const topic = useSearchParams().get('topic');
  const selected = feedbackTopics.find((t) => t.key === topic) ?? feedbackTopics[0];
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const sending = status === 'sending';
  // Keep the topic link in sync without navigating away from a draft.
  function changeTopic(key: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('topic', key);
    window.history.replaceState(null, '', url);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending || !message.trim()) return;
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: selected.subject, email: email.trim(), message: message.trim() }),
      });
      if (!response.ok || !(await response.json()).ok) throw new Error('Delivery failed');
      setStatus('sent');
      setMessage('');
      setEmail('');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <div className="compose-grid site-rim">
      <form
        className="site-panel site-padding site-form"
        onSubmit={send}
        onChange={() => {
          if (!sending) setStatus('idle');
        }}
      >
        <div className="site-field">
          <label htmlFor="subject">Topic</label>
          <select
            id="subject"
            value={selected.key}
            disabled={sending}
            onChange={(event) => changeTopic(event.target.value)}
          >
            {feedbackTopics.map((t) => (
              <option value={t.key} key={t.key}>
                {t.subject}
              </option>
            ))}
          </select>
        </div>
        <div className="site-field">
          <label htmlFor="email">Your email</label>
          <input
            id="email"
            autoComplete="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            required
            maxLength={254}
            disabled={sending}
            onChange={(e) => setEmail(e.target.value)}
            pattern={String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`}
            title="Enter a full email address such as you@example.com"
          />
        </div>
        <MessageField
          label="Message"
          value={message}
          onChange={setMessage}
          limit={5000}
          disabled={sending}
          hint="Use sample figures and leave out confidential details."
        />
        {status === 'failed' && (
          <p role="alert" className="site-error">
            We couldn’t send your message. Your draft is still here. Try again or email us directly.
          </p>
        )}
        <div className="form-actions">
          <button className="primary" disabled={sending || !message.trim()} type="submit">
            <Send aria-hidden size={17} />
            {sending ? 'Sending…' : 'Send message'}
          </button>
          <span role="status">
            {status === 'sent' && (
              <>
                <CheckCircle2 size={18} aria-hidden /> Message sent. Thank you.
              </>
            )}
          </span>
        </div>
      </form>
      <aside className="site-panel site-padding site-advice">
        <h2>
          <NotebookPen size={20} aria-hidden />
          What to include
        </h2>
        <p aria-live="polite">{selected.hint}</p>
        <hr />
        <h2>Prefer email?</h2>
        <ContactEmail />
      </aside>
    </div>
  );
}
