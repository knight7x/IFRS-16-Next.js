'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';

export default function NewDiscussionPage() {
  const { user, isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isLoaded) {
    return (
      <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', color: '#8b949e', textAlign: 'center' }}>
          Loading...
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', color: '#ffffff' }}>
          <div style={{ color: '#8b949e', marginBottom: '1rem', fontSize: '0.875rem' }}>
            <Link href="/" style={{ color: '#8b949e', textDecoration: 'none' }}>Home</Link> › <Link href="/community/discussions" style={{ color: '#8b949e', textDecoration: 'none' }}>Community</Link> › New Post
          </div>
          <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '2rem', textAlign: 'center' }}>
            <p style={{ marginBottom: '1rem', color: '#8b949e' }}>You must be signed in to create a post.</p>
            <Link href="/community/discussions" style={{ color: '#00C2D4', textDecoration: 'none' }}>
              Back to Discussions
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          content,
          userName: user?.fullName || user?.username || 'Anonymous',
        }),
      });

      if (res.status === 201) {
        router.push('/community/discussions');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create post.');
      }
    } catch (err) {
      setError('An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', color: '#ffffff' }}>
        {/* Breadcrumb */}
        <div style={{ color: '#8b949e', marginBottom: '1rem', fontSize: '0.875rem' }}>
          <Link href="/" style={{ color: '#8b949e', textDecoration: 'none' }}>Home</Link> › <Link href="/community/discussions" style={{ color: '#8b949e', textDecoration: 'none' }}>Community</Link> › New Post
        </div>

        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 2rem 0', color: '#ffffff' }}>
          Create New Post
        </h1>

        <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '1.5rem' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Title</label>
              <input 
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value.substring(0, 200))}
                placeholder="What is your question or topic?"
                style={{
                  width: '100%',
                  backgroundColor: '#0d1117',
                  border: '1px solid #21262d',
                  color: '#ffffff',
                  padding: '0.75rem',
                  borderRadius: '5px',
                  outline: 'none',
                  fontSize: '1rem'
                }}
                disabled={submitting}
              />
              <div style={{ color: '#8b949e', fontSize: '0.75rem', marginTop: '0.5rem', textAlign: 'right' }}>
                {200 - title.length} / 200 characters remaining
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Content</label>
              <textarea 
                value={content}
                onChange={(e) => setContent(e.target.value.substring(0, 3000))}
                placeholder="Describe your scenario or question in detail..."
                rows={8}
                style={{
                  width: '100%',
                  backgroundColor: '#0d1117',
                  border: '1px solid #21262d',
                  color: '#ffffff',
                  padding: '0.75rem',
                  borderRadius: '5px',
                  outline: 'none',
                  resize: 'vertical',
                  fontSize: '1rem',
                  fontFamily: 'inherit'
                }}
                disabled={submitting}
              />
              <div style={{ color: '#8b949e', fontSize: '0.75rem', marginTop: '0.5rem', textAlign: 'right' }}>
                {3000 - content.length} / 3000 characters remaining
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
              <button 
                type="submit"
                disabled={submitting}
                style={{
                  backgroundColor: submitting ? '#0d1117' : '#00C2D4',
                  color: submitting ? '#8b949e' : '#ffffff',
                  border: submitting ? '1px solid #21262d' : 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '5px',
                  fontWeight: 'bold',
                  cursor: submitting ? 'not-allowed' : 'pointer'
                }}
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
              <Link 
                href="/community/discussions"
                style={{
                  color: '#8b949e',
                  textDecoration: 'none'
                }}
              >
                Cancel
              </Link>
            </div>

            {error && (
              <div style={{ color: '#f87171', fontSize: '0.875rem' }}>
                {error}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
