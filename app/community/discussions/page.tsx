'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { MessageCircle } from 'lucide-react';

interface Post {
  id: string;
  userId: string;
  userName: string;
  title: string;
  content: string;
  createdAt: string;
}

function getRelativeTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) return `${diffInMonths} month${diffInMonths === 1 ? '' : 's'} ago`;
  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} year${diffInYears === 1 ? '' : 's'} ago`;
}

export default function CommunityDiscussionsPage() {
  const { isSignedIn, isLoaded } = useUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/community/posts');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setPosts(data);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  return (
    <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', color: '#ffffff' }}>
        {/* Breadcrumb */}
        <div style={{ color: '#8b949e', marginBottom: '1rem', fontSize: '0.875rem' }}>
          <Link href="/" style={{ color: '#8b949e', textDecoration: 'none' }}>Home</Link> › Community
        </div>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 0.5rem 0', color: '#ffffff' }}>
            Community Discussions
          </h1>
          <p style={{ color: '#8b949e', margin: '0 0 1rem 0' }}>
            Connect with IFRS 16 practitioners, share scenarios, and ask questions.
          </p>

          {!isLoaded ? null : isSignedIn ? (
            <Link 
              href="/community/discussions/new" 
              style={{ 
                backgroundColor: '#00C2D4', 
                color: '#ffffff', 
                textDecoration: 'none', 
                padding: '0.5rem 1rem', 
                borderRadius: '5px',
                fontWeight: 'bold',
                display: 'inline-block'
              }}
            >
              Create Post +
            </Link>
          ) : (
            <p style={{ color: '#8b949e', fontStyle: 'italic', margin: 0 }}>
              Sign in to create a post
            </p>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#8b949e' }}>
            Loading...
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#8b949e' }}>
            <p style={{ marginBottom: '1rem' }}>Failed to load posts.</p>
            <button 
              onClick={fetchPosts}
              style={{
                backgroundColor: 'transparent',
                border: '1px solid #21262d',
                color: '#ffffff',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#8b949e', backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px' }}>
            <MessageCircle size={48} style={{ margin: '0 auto 1rem auto', opacity: 0.5, display: 'block' }} />
            <p style={{ margin: 0 }}>No discussions yet. Be the first to post.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {posts.map((post) => (
              <Link key={post.id} href={`/community/discussions/${post.id}`} style={{ textDecoration: 'none' }}>
                <div style={{
                  backgroundColor: '#161b22',
                  border: '1px solid #21262d',
                  borderRadius: '10px',
                  padding: '1.5rem',
                  cursor: 'pointer'
                }}>
                  <h2 style={{ color: '#ffffff', fontWeight: 'bold', margin: '0 0 0.5rem 0', fontSize: '1.25rem' }}>
                    {post.title}
                  </h2>
                  <p style={{ color: '#8b949e', margin: '0 0 1rem 0', lineHeight: 1.5 }}>
                    {post.content.length > 150 ? post.content.substring(0, 150) + '...' : post.content}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                    <span style={{ color: '#8b949e' }}>{post.userName}</span>
                    <span style={{ color: '#21262d' }}>•</span>
                    <span style={{ color: '#8b949e' }}>{getRelativeTime(post.createdAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
