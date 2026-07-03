'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';

interface Post {
  id: string;
  userId: string;
  userName: string;
  title: string;
  content: string;
  createdAt: string;
}

interface Reply {
  id: string;
  postId: string;
  userId: string;
  userName: string;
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

export default function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: postId } = use(params);
  const { user, isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  const [post, setPost] = useState<Post | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [replyContent, setReplyContent] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postRes, repliesRes] = await Promise.all([
          fetch(`/api/community/posts/${postId}`),
          fetch(`/api/community/posts/${postId}/replies`)
        ]);

        if (!postRes.ok) {
          throw new Error('Post not found');
        }

        const postData = await postRes.json();
        const repliesData = await repliesRes.json();

        setPost(postData);
        setReplies(repliesData);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [postId]);

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this post? This cannot be undone.")) {
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch(`/api/community/posts/${postId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        router.push('/community/discussions');
      } else {
        const data = await res.json();
        setDeleteError(data.error || 'Failed to delete post.');
        setDeleting(false);
      }
    } catch (err) {
      setDeleteError('An unexpected error occurred.');
      setDeleting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    setReplySubmitting(true);
    setReplyError('');

    try {
      const res = await fetch(`/api/community/posts/${postId}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: replyContent,
          userName: user?.fullName || user?.username || 'Anonymous'
        })
      });

      const data = await res.json();

      if (res.status === 201) {
        setReplies([...replies, data]);
        setReplyContent('');
      } else {
        setReplyError(data.error || 'Failed to create reply.');
      }
    } catch (err) {
      setReplyError('An unexpected error occurred.');
    } finally {
      setReplySubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', color: '#8b949e', textAlign: 'center' }}>
          Loading...
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', color: '#8b949e', textAlign: 'center' }}>
          <p style={{ marginBottom: '1rem' }}>Post not found.</p>
          <Link href="/community/discussions" style={{ color: '#00C2D4', textDecoration: 'none' }}>
            Back to Discussions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#0d1117', minHeight: '100vh', padding: '2rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', color: '#ffffff' }}>
        {/* Breadcrumb */}
        <div style={{ color: '#8b949e', marginBottom: '2rem', fontSize: '0.875rem' }}>
          <Link href="/" style={{ color: '#8b949e', textDecoration: 'none' }}>Home</Link> › <Link href="/community/discussions" style={{ color: '#8b949e', textDecoration: 'none' }}>Community</Link> › {post.title}
        </div>

        {/* Post Display */}
        <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '2rem', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0 0 1rem 0', color: '#ffffff', lineHeight: 1.2 }}>
            {post.title}
          </h1>
          <div style={{ color: '#ffffff', lineHeight: 1.6, marginBottom: '2rem', whiteSpace: 'pre-wrap' }}>
            {post.content}
          </div>
          <div style={{ color: '#8b949e', fontSize: '0.875rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span>{post.userName}</span>
              <span style={{ margin: '0 0.5rem' }}>•</span>
              <span>{new Date(post.createdAt).toLocaleString()}</span>
            </div>
            
            {isLoaded && isSignedIn && user?.id === post.userId && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <button 
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#f87171',
                    border: '1px solid #f87171',
                    padding: '0.5rem 1rem',
                    borderRadius: '5px',
                    cursor: deleting ? 'not-allowed' : 'pointer',
                    fontSize: '0.875rem'
                  }}
                >
                  {deleting ? 'Deleting...' : 'Delete Post'}
                </button>
                {deleteError && (
                  <div style={{ color: '#f87171', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                    {deleteError}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Replies Section */}
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0 0 1.5rem 0', color: '#ffffff' }}>
            Replies ({replies.length})
          </h2>

          {replies.length === 0 ? (
            <p style={{ color: '#8b949e', fontStyle: 'italic', margin: '0 0 2rem 0' }}>
              No replies yet. Be the first to reply.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              {replies.map(reply => (
                <div key={reply.id} style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                    <span style={{ color: '#c9d1d9', fontWeight: 'bold' }}>{reply.userName}</span>
                    <span style={{ color: '#21262d' }}>•</span>
                    <span style={{ color: '#8b949e' }}>{getRelativeTime(reply.createdAt)}</span>
                  </div>
                  <div style={{ color: '#ffffff', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                    {reply.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reply Form */}
        <div style={{ backgroundColor: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '1.5rem' }}>
          {!isLoaded ? (
            <p style={{ color: '#8b949e', margin: 0 }}>Loading...</p>
          ) : !isSignedIn ? (
            <p style={{ color: '#8b949e', margin: 0 }}>Sign in to reply.</p>
          ) : (
            <form onSubmit={handleReplySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value.substring(0, 3000))}
                placeholder="Write a reply..."
                rows={4}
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
                disabled={replySubmitting}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ color: '#8b949e', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                  {3000 - replyContent.length} / 3000 characters remaining
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={replySubmitting || !replyContent.trim()}
                    style={{
                      backgroundColor: replySubmitting || !replyContent.trim() ? '#0d1117' : '#00C2D4',
                      color: replySubmitting || !replyContent.trim() ? '#8b949e' : '#ffffff',
                      border: replySubmitting || !replyContent.trim() ? '1px solid #21262d' : 'none',
                      padding: '0.5rem 1.5rem',
                      borderRadius: '5px',
                      fontWeight: 'bold',
                      cursor: replySubmitting || !replyContent.trim() ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {replySubmitting ? 'Posting...' : 'Reply'}
                  </button>
                  {replyError && (
                    <div style={{ color: '#f87171', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                      {replyError}
                    </div>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
