'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useUser, SignInButton } from '@/components/Account';
import { useRouter } from 'next/navigation';

export default function NewDiscussionPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isLoaded) {
    return (
      <div className="w-full px-4 py-8 md:p-8">
        <div className="max-w-3xl mx-auto text-slate-500 dark:text-[#8b949e] text-center">Loading...</div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="w-full px-4 py-8 md:p-8">
        <div className="max-w-3xl mx-auto text-slate-900 dark:text-white">
          <div className="text-slate-500 dark:text-[#8b949e] mb-4 text-sm">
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
            › New Post
          </div>
          <div className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-8 text-center">
            <p className="mb-4 text-slate-500 dark:text-[#8b949e]">You must be signed in to create a post.</p>
            <SignInButton mode="modal">
              <button className="text-highlight bg-transparent border-none p-0 cursor-pointer hover:underline text-base font-normal mb-4 block mx-auto">
                Sign in
              </button>
            </SignInButton>
            <Link
              href="/community/discussions"
              className="text-slate-500 dark:text-[#8b949e] no-underline hover:underline"
            >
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
    <div className="w-full px-4 py-8 md:p-8">
      <div className="max-w-3xl mx-auto text-slate-900 dark:text-white">
        {/* Breadcrumb */}
        <div className="text-slate-500 dark:text-[#8b949e] mb-4 text-sm">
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
          › New Post
        </div>

        <h1 className="text-3xl font-bold mb-8 text-slate-900 dark:text-white">Create New Post</h1>

        <div className="bg-white dark:bg-[var(--bg-primary)] border border-slate-200 dark:border-[var(--border-color)] rounded-lg p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div>
              <label className="block mb-2 font-bold">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value.substring(0, 200))}
                placeholder="What is your question or topic?"
                className="w-full bg-slate-50 dark:bg-[var(--input-fill)] border border-slate-300 dark:border-[var(--border-color)] text-slate-900 dark:text-white p-3 rounded-md outline-none focus:border-highlight transition-colors"
                disabled={submitting}
              />
              <div className="text-slate-500 dark:text-[#8b949e] text-xs mt-2 text-right">
                {200 - title.length} / 200 characters remaining
              </div>
            </div>

            <div>
              <label className="block mb-2 font-bold">Content</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value.substring(0, 3000))}
                placeholder="Describe your scenario or question in detail..."
                rows={8}
                className="w-full bg-slate-50 dark:bg-[var(--input-fill)] border border-slate-300 dark:border-[var(--border-color)] text-slate-900 dark:text-white p-3 rounded-md outline-none focus:border-highlight transition-colors resize-y font-inherit"
                disabled={submitting}
              />
              <div className="text-slate-500 dark:text-[#8b949e] text-xs mt-2 text-right">
                {3000 - content.length} / 3000 characters remaining
              </div>
            </div>

            <div className="flex items-center gap-4 mt-2">
              <button
                type="submit"
                disabled={submitting}
                className={`px-6 py-3 rounded-md font-bold transition-colors ${
                  submitting
                    ? 'bg-slate-100 dark:bg-[var(--input-fill)] text-slate-400 dark:text-[#8b949e] border border-slate-200 dark:border-[var(--border-color)] cursor-not-allowed'
                    : 'bg-action text-white hover:opacity-90 cursor-pointer'
                }`}
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
              <Link
                href="/community/discussions"
                className="text-slate-500 dark:text-[#8b949e] no-underline hover:underline"
              >
                Cancel
              </Link>
            </div>

            {error && <div className="text-[#f87171] text-sm mt-2">{error}</div>}
          </form>
        </div>
      </div>
    </div>
  );
}
