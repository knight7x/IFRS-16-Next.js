'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUser, SignInButton } from '@clerk/nextjs';
import { ArrowBigUp, ArrowBigDown, MessageSquare, Share, ShieldAlert } from 'lucide-react';

interface Post {
  id: string;
  title: string;
  body: string;
  userName: string;
  createdAt: string;
  upvotes: number;
}

function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export default function DiscussionsPage() {
  const { isSignedIn } = useUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userVotes, setUserVotes] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch('/api/community/posts')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load posts');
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

  const handleVote = async (postId: string, direction: number) => {
    if (!isSignedIn) {
      alert("Please sign in to vote");
      return;
    }

    const currentVote = userVotes[postId] || 0;
    
    // If clicking same direction, remove vote (toggle off)
    // If clicking opposite, switch vote
    const newVote = currentVote === direction ? 0 : direction;
    const voteDelta = newVote - currentVote;

    // Optimistic update
    setUserVotes(prev => ({ ...prev, [postId]: newVote }));
    setPosts(prev => prev.map(p => 
      p.id === postId ? { ...p, upvotes: p.upvotes + voteDelta } : p
    ));

    try {
      await fetch(`/api/community/posts/${postId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction: voteDelta })
      });
    } catch (error) {
      // Revert on error
      setUserVotes(prev => ({ ...prev, [postId]: currentVote }));
      setPosts(prev => prev.map(p => 
        p.id === postId ? { ...p, upvotes: p.upvotes - voteDelta } : p
      ));
    }
  };

  return (
    <div className="bg-[#DAE0E6] dark:bg-[#030303] min-h-screen text-slate-900 dark:text-white">
      {/* Subreddit-style Header */}
      <div className="bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#00C2D4] flex items-center justify-center text-2xl text-white font-bold shadow-md border-4 border-white dark:border-[#1A1A1B]">
              r/
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                LeaseAccounting Community
              </h1>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                r/ifrs16_practitioners
              </p>
            </div>
          </div>
          
          <div className="shrink-0">
             {isSignedIn ? (
              <Link href="/community/discussions/new" 
                className="bg-[#00C2D4] hover:bg-[#00a8b8] text-white font-bold py-2 px-6 rounded-full text-sm inline-flex items-center justify-center transition-colors shadow-sm">
                + Create Post
              </Link>
            ) : (
              <SignInButton mode="modal">
                <button className="bg-[#00C2D4] hover:bg-[#00a8b8] text-white font-bold py-2 px-6 rounded-full text-sm inline-flex items-center justify-center transition-colors shadow-sm">
                  Join / Sign In
                </button>
              </SignInButton>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Feed */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {loading && (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-[#1A1A1B] rounded-md border border-slate-200 dark:border-slate-800">
              Loading posts...
            </div>
          )}

          {error && (
            <div className="p-4 text-center text-red-500 bg-red-50 dark:bg-red-900/10 rounded-md border border-red-200 dark:border-red-900/30">
              {error}
            </div>
          )}

          {!loading && !error && posts.length === 0 && (
            <div className="text-center py-16 px-5 text-slate-500 dark:text-slate-400 bg-white dark:bg-[#1A1A1B] rounded-md border border-slate-200 dark:border-slate-800">
              <div className="text-4xl mb-3">💬</div>
              <p className="font-medium text-lg text-slate-900 dark:text-white mb-2">No posts yet</p>
              <p className="text-sm">Be the first to share an IFRS 16 scenario.</p>
            </div>
          )}

          {!loading && !error && posts.map(post => {
            const vote = userVotes[post.id] || 0;
            return (
              <div key={post.id} className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-slate-800 rounded-md hover:border-slate-400 dark:hover:border-slate-500 cursor-pointer flex transition-colors overflow-hidden group">
                {/* Voting Column */}
                <div className="bg-slate-50 dark:bg-[#1A1A1B]/50 w-10 sm:w-12 p-2 flex flex-col items-center gap-1 border-r border-transparent">
                  <button onClick={(e) => { e.preventDefault(); handleVote(post.id, 1); }} 
                    className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-[#272729] transition-colors ${vote === 1 ? 'text-orange-500' : 'text-slate-400 dark:text-slate-500 hover:text-orange-500'}`}>
                    <ArrowBigUp className="w-5 h-5 sm:w-6 sm:h-6" fill={vote === 1 ? "currentColor" : "none"} strokeWidth={1.5} />
                  </button>
                  <span className={`text-xs font-bold ${vote === 1 ? 'text-orange-500' : vote === -1 ? 'text-blue-500' : 'text-slate-900 dark:text-white'}`}>
                    {post.upvotes}
                  </span>
                  <button onClick={(e) => { e.preventDefault(); handleVote(post.id, -1); }} 
                    className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-[#272729] transition-colors ${vote === -1 ? 'text-blue-500' : 'text-slate-400 dark:text-slate-500 hover:text-blue-500'}`}>
                    <ArrowBigDown className="w-5 h-5 sm:w-6 sm:h-6" fill={vote === -1 ? "currentColor" : "none"} strokeWidth={1.5} />
                  </button>
                </div>
                
                {/* Content */}
                <div className="flex-1 p-2 sm:p-3 pt-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-200">r/ifrs16</span>
                    <span>•</span>
                    <span>Posted by u/{post.userName.replace(/\s+/g, '_').toLowerCase()}</span>
                    <span>{timeAgo(post.createdAt)}</span>
                  </div>
                  
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2 leading-tight pr-4">
                    {post.title}
                  </h2>
                  
                  <div className="text-sm text-slate-700 dark:text-slate-300 mb-3 whitespace-pre-wrap max-h-64 overflow-hidden relative" style={{ maskImage: post.body.length > 400 ? 'linear-gradient(180deg, #000 60%, transparent)' : 'none' }}>
                    {post.body}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs font-bold">
                    <button className="flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#272729] transition-colors">
                      <MessageSquare className="w-4 h-4" />
                      {Math.floor(Math.random() * 10)} Comments
                    </button>
                    <button className="flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#272729] transition-colors">
                      <Share className="w-4 h-4" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Sidebar */}
        <div className="hidden lg:flex flex-col gap-4">
          <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <div className="h-10 bg-[#00C2D4] w-full"></div>
            <div className="p-4 relative">
              <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2 flex items-center gap-2">
                About Community
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                A community for accountants, controllers, and developers dealing with IFRS 16 and ASC 842 lease accounting standards. Share edge cases, ask questions, and learn best practices.
              </p>
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900 dark:text-white text-lg">1.2k</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Members</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900 dark:text-white text-lg flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span> 42
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Online</span>
                </div>
              </div>

              {isSignedIn ? (
                <Link href="/community/discussions/new" 
                  className="w-full bg-[#00C2D4] hover:bg-[#00a8b8] text-white font-bold py-2 rounded-full text-sm flex items-center justify-center transition-colors">
                  Create Post
                </Link>
              ) : (
                <SignInButton mode="modal">
                  <button className="w-full bg-[#00C2D4] hover:bg-[#00a8b8] text-white font-bold py-2 rounded-full text-sm flex items-center justify-center transition-colors">
                    Join Community
                  </button>
                </SignInButton>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-slate-800 rounded-md p-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-3 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-500" />
              Community Rules
            </h3>
            <ol className="text-sm text-slate-600 dark:text-slate-400 space-y-3 list-decimal list-inside marker:font-bold marker:text-slate-500">
              <li className="pl-1">No confidential company data.</li>
              <li className="pl-1">Be respectful and professional.</li>
              <li className="pl-1">Use clear post titles.</li>
              <li className="pl-1">Check the IFRS 16 guidelines before asking.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
