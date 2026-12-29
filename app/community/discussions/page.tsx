'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useUser, SignInButton } from '@/components/Account';
import { MessageCircle } from 'lucide-react';

interface Post {
  id: string;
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

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function fetchPosts() {
      try {
        const res = await fetch('/api/community/posts', { signal: controller.signal });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (!controller.signal.aborted) setPosts(data);
      } catch (err) {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchPosts();
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="w-full px-4 py-8 md:p-8">
      <div className="max-w-3xl mx-auto text-slate-900 dark:text-white">
        {/* Breadcrumb */}
        <div className="text-slate-500 dark:text-[#8b949e] mb-4 text-sm">
          <Link href="/" className="text-slate-500 dark:text-[#8b949e] no-underline hover:underline">
            Home
          </Link>{' '}
          › Community
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-slate-900 dark:text-white">Community Discussions</h1>
          <p className="text-slate-500 dark:text-[#8b949e] mb-4">
            Connect with IFRS 16 practitioners, share scenarios, and ask questions.
          </p>

          {!isLoaded ? null : isSignedIn ? (
            <Link
              href="/community/discussions/new"
              className="bg-action text-white px-4 py-2 rounded-md font-bold inline-block hover:opacity-90 transition-opacity"
            >
              Create Post +
            </Link>
          ) : (
            <SignInButton mode="modal">
              <button className="text-highlight italic m-0 bg-transparent border-none p-0 cursor-pointer hover:underline text-base font-normal">
                Sign in to create a post
              </button>
            </SignInButton>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center p-12 text-slate-500 dark:text-[#8b949e]">Loading...</div>
        ) : error ? (
          <div className="text-center p-12 text-slate-500 dark:text-[#8b949e]">
            <p className="mb-4">Failed to load posts.</p>
            <button
              onClick={() => {
                setLoading(true);
                setError(false);
                setAttempt((i) => i + 1);
              }}
              className="bg-transparent border border-slate-300 dark:border-[var(--border-color)] text-slate-900 dark:text-white px-4 py-2 rounded-md cursor-pointer hover:bg-slate-100 dark:hover:bg-[var(--bg-primary)] transition-colors"
            >
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center p-16 text-slate-500 dark:text-[#8b949e] bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg">
            <MessageCircle size={48} className="mx-auto mb-4 opacity-50 block" />
            <p className="m-0">No discussions yet. Be the first to post.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <Link key={post.id} href={`/community/discussions/${post.id}`} className="no-underline group">
                <div className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-[var(--tint)] transition-colors">
                  <h2 className="text-slate-900 dark:text-white font-bold mb-2 text-xl group-hover:text-highlight transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-slate-600 dark:text-[#8b949e] mb-4 leading-relaxed">
                    {post.content.length > 150 ? post.content.substring(0, 150) + '...' : post.content}
                  </p>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-500 dark:text-[#8b949e]">{post.userName}</span>
                    <span className="text-slate-300 dark:text-[#21262d]">•</span>
                    <span className="text-slate-400 dark:text-[#8b949e]">
                      {getRelativeTime(post.createdAt)}
                    </span>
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
