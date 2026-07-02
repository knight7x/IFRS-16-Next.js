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
    <div className="bg-slate-50 dark:bg-[#0B1A28] min-h-screen text-slate-900 dark:text-white">
      <div className="px-4 sm:px-12 py-4 border-b border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
        <Link href="/" className="text-[#00C2D4] no-underline">
          Home
        </Link>
        {' › '}
        <span className="text-slate-900 dark:text-slate-200">
          Community
        </span>
      </div>

      <div className="px-6 py-12 max-w-3xl mx-auto text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2">
          Community Discussions
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-base mb-6">
          Ask questions, share scenarios, and 
          connect with other IFRS 16 practitioners.
        </p>

        {isSignedIn ? (
          <Link href="/community/discussions/new" 
            className="bg-[#00C2D4] hover:bg-[#00a8b8] text-black font-bold py-3 px-7 rounded-lg text-sm inline-block transition-colors">
            + Create Post
          </Link>
        ) : (
          <SignInButton mode="modal">
            <button className="bg-transparent border-none text-sm text-[#00C2D4] cursor-pointer hover:underline p-0">
              Sign in to create a post
            </button>
          </SignInButton>
        )}
      </div>

      <div className="max-w-3xl mx-auto px-6 pb-20">
        {loading && (
          <p className="text-center text-slate-500 dark:text-slate-400">
            Loading...
          </p>
        )}

        {error && (
          <p className="text-center text-red-500">
            {error}
          </p>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="text-center py-16 px-5 text-slate-500 dark:text-slate-400">
            <div className="text-4xl mb-3">
              💬
            </div>
            No discussions yet. Be the first to post.
          </div>
        )}

        <div className="flex flex-col gap-3">
          {posts.map(post => (
            <div key={post.id} className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
              <div className="text-slate-900 dark:text-white font-semibold text-base mb-1.5">
                {post.title}
              </div>
              <div className="text-slate-600 dark:text-slate-400 text-sm mb-2.5 leading-relaxed">
                {post.body.length > 150 
                  ? post.body.slice(0, 150) + '...' 
                  : post.body}
              </div>
              <div className="text-slate-500 dark:text-slate-500 text-xs flex justify-between">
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
