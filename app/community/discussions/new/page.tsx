'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';

export default function NewPostPage() {
  const { isSignedIn, isLoaded, user } = useUser();
  const router = useRouter();
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    if (!title.trim() || !body.trim()) {
      setErrorMsg('Please fill in both fields.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMsg('');

    try {
      const res = await fetch(
        '/api/community/posts', 
        {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json' 
          },
          body: JSON.stringify({
            title: title.trim(),
            body: body.trim(),
            userName: user?.fullName || 
              user?.username || 'Anonymous'
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || 'Failed to create post'
        );
      }

      router.push('/community/discussions');

    } catch (err: any) {
      setErrorMsg(err.message || 
        'Something went wrong');
      setStatus('error');
    }
  };

  const inputStyle = {
    width: '100%',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '12px 16px',
    fontSize: '14px',
    color: '#e6edf3',
    outline: 'none',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#e6edf3',
    marginBottom: '8px'
  };

  if (!isLoaded) {
    return (
      <div style={{
        backgroundColor: '#0d1117',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#8b949e'
      }}>
        Loading...
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div style={{
        backgroundColor: '#0d1117',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        color: '#e6edf3'
      }}>
        <p style={{ color: '#8b949e' }}>
          Sign in to create a post.
        </p>
        <Link href="/community/discussions" 
          style={{ 
            color: '#00C2D4', 
            fontSize: '14px' 
          }}>
          ← Back to Discussions
        </Link>
      </div>
    );
  }

  return (
    <div style={{
      backgroundColor: '#0d1117',
      minHeight: '100vh',
      color: '#e6edf3'
    }}>
      <div style={{
        padding: '16px 48px',
        borderBottom: '1px solid #21262d',
        fontSize: '13px',
        color: '#8b949e'
      }}>
        <Link href="/" style={{ 
          color: '#00C2D4', textDecoration: 'none' 
        }}>
          Home
        </Link>
        {' › '}
        <Link href="/community/discussions" style={{ 
          color: '#00C2D4', textDecoration: 'none' 
        }}>
          Community
        </Link>
        {' › '}
        <span style={{ color: '#e6edf3' }}>
          New Post
        </span>
      </div>

      <div style={{
        maxWidth: '640px',
        margin: '0 auto',
        padding: '48px 24px'
      }}>
        <h1 style={{
          fontSize: '24px',
          fontWeight: '800',
          color: '#ffffff',
          marginBottom: '24px'
        }}>
          Create a Post
        </h1>

        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '20px' 
        }}>
          <div>
            <label style={labelStyle}>Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="What's your question or topic?"
              maxLength={200}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Body</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={8}
              placeholder="Describe your scenario, question, or discussion topic..."
              maxLength={5000}
              style={{
                ...inputStyle,
                resize: 'vertical',
                lineHeight: '1.6'
              }}
            />
          </div>

          {status === 'error' && (
            <p style={{ 
              color: '#f87171', fontSize: '13px' 
            }}>
              {errorMsg}
            </p>
          )}

          <div style={{ 
            display: 'flex', gap: '10px' 
          }}>
            <button
              onClick={handleSubmit}
              disabled={status === 'loading'}
              style={{
                backgroundColor: '#00C2D4',
                color: '#000000',
                fontWeight: '700',
                fontSize: '14px',
                padding: '12px 28px',
                borderRadius: '8px',
                border: 'none',
                cursor: status === 'loading' 
                  ? 'not-allowed' : 'pointer',
                opacity: status === 'loading' 
                  ? 0.7 : 1
              }}>
              {status === 'loading' 
                ? 'Posting...' : 'Post'}
            </button>

            <Link href="/community/discussions" 
              style={{
                color: '#8b949e',
                fontSize: '14px',
                padding: '12px 20px',
                textDecoration: 'none'
              }}>
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
