'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useUser, SignInButton } from '@/components/Account';
import { useRouter } from 'next/navigation';

interface Post {
  canDelete: boolean;
  id: string;
  userName: string;
  title: string;
  content: string;
  createdAt: string;
}

interface Reply {
  id: string;
  postId: string;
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
          fetch(`/api/community/posts/${postId}/replies`),
        ]);

        if (!postRes.ok || !repliesRes.ok) {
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
  }, [postId, user?.id]);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post? This cannot be undone.')) {
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch(`/api/community/posts/${postId}`, {
        method: 'DELETE',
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
        }),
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
      <div className="w-full px-4 py-8 md:p-8">
        <div className="max-w-3xl mx-auto text-slate-500 dark:text-[#8b949e] text-center">Loading...</div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="w-full px-4 py-8 md:p-8">
        <div className="max-w-3xl mx-auto text-slate-500 dark:text-[#8b949e] text-center">
          <p className="mb-4">Post not found.</p>
          <Link href="/community/discussions" className="text-highlight no-underline hover:underline">
            Back to Discussions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-8 md:p-8">
      <div className="max-w-3xl mx-auto text-slate-900 dark:text-white">
        {/* Breadcrumb */}
        <div className="text-slate-500 dark:text-[#8b949e] mb-8 text-sm">
          <Link href="/" className="text-slate-500 dark:text-[#8b949e] no-underline hover:underline">
            Home
          </Link>{' '}
          ›{' '}
          <Link
            href="/community/discussions"
            className="text-slate-500 dark:text-[#8b949e] no-underline hover:underline"
          >
            Community
          </Link>{' '}
          › {post.title}
        </div>

        {/* Post Display */}
        <div className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-8 mb-8">
          <h1 className="text-3xl font-bold mb-4 text-slate-900 dark:text-white leading-tight">
            {post.title}
          </h1>
          <div className="text-slate-700 dark:text-white leading-relaxed mb-8 whitespace-pre-wrap">
            {post.content}
          </div>
          <div className="text-slate-500 dark:text-[#8b949e] text-sm flex justify-between items-start">
            <div className="flex items-center gap-2">
              <span>{post.userName}</span>
              <span className="text-slate-300 dark:text-[#21262d]">•</span>
              <span>{new Date(post.createdAt).toLocaleString()}</span>
            </div>

            {isLoaded && isSignedIn && post.canDelete && (
              <div className="flex flex-col items-end">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className={`bg-transparent text-[#f87171] border border-[#f87171] px-4 py-2 rounded-md text-sm transition-colors ${
                    deleting
                      ? 'cursor-not-allowed opacity-50'
                      : 'cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/30'
                  }`}
                >
                  {deleting ? 'Deleting...' : 'Delete Post'}
                </button>
                {deleteError && <div className="text-[#f87171] text-xs mt-2">{deleteError}</div>}
              </div>
            )}
          </div>
        </div>

        {/* Replies Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white">
            Replies ({replies.length})
          </h2>

          {replies.length === 0 ? (
            <p className="text-slate-500 dark:text-[#8b949e] italic mb-8">
              No replies yet. Be the first to reply.
            </p>
          ) : (
            <div className="flex flex-col gap-4 mb-8">
              {replies.map((reply) => (
                <div
                  key={reply.id}
                  className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-6"
                >
                  <div className="flex items-center gap-2 text-sm mb-3">
                    <span className="text-slate-900 dark:text-[#c9d1d9] font-bold">{reply.userName}</span>
                    <span className="text-slate-300 dark:text-[#21262d]">•</span>
                    <span className="text-slate-500 dark:text-[#8b949e]">
                      {getRelativeTime(reply.createdAt)}
                    </span>
                  </div>
                  <div className="text-slate-700 dark:text-white leading-relaxed whitespace-pre-wrap">
                    {reply.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reply Form */}
        <div className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-6">
          {!isLoaded ? (
            <p className="text-slate-500 dark:text-[#8b949e] m-0">Loading...</p>
          ) : !isSignedIn ? (
            <SignInButton mode="modal">
              <button className="text-highlight m-0 bg-transparent border-none p-0 cursor-pointer hover:underline text-base font-normal">
                Sign in to reply.
              </button>
            </SignInButton>
          ) : (
            <form onSubmit={handleReplySubmit} className="flex flex-col gap-4">
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value.substring(0, 3000))}
                placeholder="Write a reply..."
                rows={4}
                className="w-full bg-slate-50 dark:bg-[var(--input-fill)] border border-slate-300 dark:border-[var(--border-color)] text-slate-900 dark:text-white p-3 rounded-md outline-none focus:border-highlight transition-colors resize-y font-inherit"
                disabled={replySubmitting}
              />
              <div className="flex justify-between items-start">
                <div className="text-slate-500 dark:text-[#8b949e] text-xs mt-2">
                  {3000 - replyContent.length} / 3000 characters remaining
                </div>
                <div className="flex flex-col items-end">
                  <button
                    type="submit"
                    disabled={replySubmitting || !replyContent.trim()}
                    className={`px-6 py-2 rounded-md font-bold transition-colors ${
                      replySubmitting || !replyContent.trim()
                        ? 'bg-slate-100 dark:bg-[var(--input-fill)] text-slate-400 dark:text-[#8b949e] border border-slate-200 dark:border-[var(--border-color)] cursor-not-allowed'
                        : 'bg-action text-white hover:opacity-90 cursor-pointer'
                    }`}
                  >
                    {replySubmitting ? 'Posting...' : 'Reply'}
                  </button>
                  {replyError && <div className="text-[#f87171] text-sm mt-2">{replyError}</div>}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
