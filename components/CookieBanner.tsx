'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        if (!localStorage.getItem('cookie-consent')) setVisible(true);
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!visible) return null;
  return (
    <aside
      aria-label="Site storage"
      className="non-printable bg-[#0b1a28] border-t border-slate-600 text-white"
    >
      <div className="max-w-7xl mx-auto p-5 flex gap-4 flex-wrap justify-between items-center">
        <p className="text-sm text-slate-200">
          This site uses browser storage for drafts and preferences, and essential cookies for sign-in.{' '}
          <Link className="text-[#56e0cf] underline" href="/legal/cookies">
            Cookie policy
          </Link>
        </p>
        <button
          className="text-sm border border-slate-400 rounded-lg px-4 py-2"
          onClick={() => {
            try {
              localStorage.setItem('cookie-consent', 'essential');
            } catch {}
            setVisible(false);
          }}
        >
          Got it
        </button>
      </div>
    </aside>
  );
}
