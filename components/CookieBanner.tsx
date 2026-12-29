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
    <aside aria-label="Site storage" className="storage-note">
      <p>
        This site uses browser storage for drafts and preferences, and essential cookies for sign-in.{' '}
        <Link href="/legal/cookies">Cookie policy</Link>
      </p>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          try {
            localStorage.setItem('cookie-consent', 'essential');
          } catch {}
          setVisible(false);
        }}
      >
        Got it
      </button>
    </aside>
  );
}
