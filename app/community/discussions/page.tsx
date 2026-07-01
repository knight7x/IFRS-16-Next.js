'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUser, SignInButton } from '@clerk/nextjs';

interface Post {
  id: string;
  title: string;
  body: string;
  userName: string;
  createdAt: string;
  upvotes: number;
}

export default function DiscussionsPage() {
  const { isSignedIn } = useUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/community/posts')
      .then(res => {
        if (!res.ok) throw new Error(
          'Failed to load posts'
        );
        return res.json();
      })
      .then(data => {
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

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
        <span style={{ color: '#e6edf3' }}>
          Community
        </span>
      </div>

      <div style={{
        padding: '48px 24px 32px',
        maxWidth: '700px',
        margin: '0 auto',
        textAlign: 'center'
      }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: '800',
          color: '#ffffff',
          marginBottom: '8px'
        }}>
          Community Discussions
        </h1>
        <p style={{
          color: '#8b949e',
          fontSize: '15px',
          marginBottom: '24px'
        }}>
          Ask questions, share scenarios, and 
          connect with other IFRS 16 practitioners.
        </p>

        {isSignedIn ? (
          <Link href="/community/discussions/new" 
            style={{
              backgroundColor: '#00C2D4',
              color: '#000000',
              fontWeight: '700',
              padding: '12px 28px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '14px',
              display: 'inline-block'
            }}>
            + Create Post
          </Link>
        ) : (
          <SignInButton mode="modal">
            <button style={{ 
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '13px', 
              color: '#00C2D4',
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0
            }}>
              Sign in to create a post
            </button>
          </SignInButton>
        )}
      </div>

      <div style={{
        maxWidth: '700px',
        margin: '0 auto',
        padding: '0 24px 80px'
      }}>
        {loading && (
          <p style={{ 
            textAlign: 'center', color: '#8b949e' 
          }}>
            Loading...
          </p>
        )}

        {error && (
          <p style={{ 
            textAlign: 'center', color: '#f87171' 
          }}>
            {error}
          </p>
        )}

        {!loading && !error && posts.length === 0 && (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: '#8b949e'
          }}>
            <div style={{ 
              fontSize: '32px', marginBottom: '12px' 
            }}>
              💬
            </div>
            No discussions yet. Be the first to post.
          </div>
        )}

        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '10px' 
        }}>
          {posts.map(post => (
            <div key={post.id} style={{
              backgroundColor: '#161b22',
              border: '1px solid #21262d',
              borderRadius: '10px',
              padding: '18px'
            }}>
              <div style={{
                color: '#ffffff',
                fontWeight: '600',
                fontSize: '15px',
                marginBottom: '6px'
              }}>
                {post.title}
              </div>
              <div style={{
                color: '#8b949e',
                fontSize: '13px',
                marginBottom: '10px',
                lineHeight: '1.5'
              }}>
                {post.body.length > 150 
                  ? post.body.slice(0, 150) + '...' 
                  : post.body}
              </div>
              <div style={{
                color: '#666',
                fontSize: '12px',
                display: 'flex',
                justifyContent: 'space-between'
              }}>
                <span>by {post.userName}</span>
                <span>▲ {post.upvotes}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
