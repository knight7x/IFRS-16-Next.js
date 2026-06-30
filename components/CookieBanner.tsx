'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(
      'cookie-consent'
    );
    if (!consent) {
      setTimeout(() => {
        setVisible(true);
      }, 0);
    }
  }, []);

  const handleConsent = (
    level: 'all' | 'optional' | 'decline'
  ) => {
    localStorage.setItem('cookie-consent', level);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: '#161b22',
      borderTop: '1px solid #30363d',
      color: '#e6edf3',
      padding: '20px 24px',
      zIndex: 150,
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px'
    }}>
      <p style={{
        fontSize: '13px',
        color: '#8b949e',
        margin: 0,
        maxWidth: '480px',
        lineHeight: '1.5'
      }}>
        We use cookies to ensure you get the best 
        experience on our lease accounting platform. 
        Essential cookies keep you signed in and 
        remember your preferences. See our{' '}
        <Link href="/legal/cookies" style={{
          color: '#00C2D4',
          textDecoration: 'underline'
        }}>
          Cookies Policy
        </Link>.
      </p>

      <div style={{
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        flexShrink: 0
      }}>
        <button
          onClick={() => handleConsent('decline')}
          style={{
            backgroundColor: 'transparent',
            color: '#8b949e',
            border: '1px solid #343536',
            borderRadius: '6px',
            padding: '9px 16px',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer'
          }}>
          Decline All
        </button>

        <button
          onClick={() => handleConsent('optional')}
          style={{
            backgroundColor: 'transparent',
            color: '#e6edf3',
            border: '1px solid #343536',
            borderRadius: '6px',
            padding: '9px 16px',
            fontSize: '13px',
            fontWeight: '500',
            cursor: 'pointer'
          }}>
          Accept Optional
        </button>

        <button
          onClick={() => handleConsent('all')}
          style={{
            backgroundColor: '#00C2D4',
            color: '#000000',
            border: 'none',
            borderRadius: '6px',
            padding: '9px 20px',
            fontSize: '13px',
            fontWeight: '700',
            cursor: 'pointer'
          }}>
          Accept All
        </button>
      </div>
    </div>
  );
}
