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

  if (!isLoaded) {
    return (
      <div className="bg-slate-50 dark:bg-[#0B1A28] min-h-screen flex items-center justify-center text-slate-500 dark:text-slate-400">
        Loading...
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="bg-slate-50 dark:bg-[#0B1A28] min-h-screen flex flex-col items-center justify-center gap-4 text-slate-900 dark:text-white">
        <p className="text-slate-500 dark:text-slate-400">
          Sign in to create a post.
        </p>
        <Link href="/community/discussions" className="text-[#00C2D4] text-sm hover:underline">
          ← Back to Discussions
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-[#0B1A28] min-h-screen text-slate-900 dark:text-white">
      <div className="px-4 sm:px-12 py-4 border-b border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
        <Link href="/" className="text-[#00C2D4] no-underline">
          Home
        </Link>
        {' › '}
        <Link href="/community/discussions" className="text-[#00C2D4] no-underline">
          Community
        </Link>
        {' › '}
        <span className="text-slate-900 dark:text-slate-200">
          New Post
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-6">
          Create a Post
        </h1>

        <div className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="What's your question or topic?"
              maxLength={200}
              className="w-full bg-white dark:bg-[#161b22] border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00C2D4] focus:ring-1 focus:ring-[#00C2D4] placeholder-slate-400"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Body</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={8}
              placeholder="Describe your scenario, question, or discussion topic..."
              maxLength={5000}
              className="w-full bg-white dark:bg-[#161b22] border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00C2D4] focus:ring-1 focus:ring-[#00C2D4] placeholder-slate-400 resize-y leading-relaxed"
            />
          </div>

          {status === 'error' && (
            <p className="text-red-500 text-sm">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={status === 'loading'}
              className={`bg-[#00C2D4] hover:bg-[#00a8b8] text-black font-bold text-sm py-3 px-7 rounded-lg transition-colors ${status === 'loading' ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
            >
              {status === 'loading' ? 'Posting...' : 'Post'}
            </button>

            <Link href="/community/discussions" 
              className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300 text-sm py-3 px-5 transition-colors">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
