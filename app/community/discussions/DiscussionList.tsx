'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Plus, Search, ChevronRight } from 'lucide-react';
import { pageSearch } from '@/lib/pageSearch';
import { useUser } from '@/components/Account';
import { SitePage } from '@/components/SitePage';
import { Byline, CommunitySignIn, discussions, LoadError, type Post } from './shared';

export default function DiscussionList() {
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
        if (!Array.isArray(data)) throw new Error('Invalid posts');
        if (!controller.signal.aborted) setPosts(data);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchPosts();
    return () => controller.abort();
  }, [attempt]);

  const [query, setQuery] = useState('');
  const term = query.trim();
  const match = pageSearch(term);
  const matches = posts.filter((post) => match(post.title, post.content, post.userName));

  return (
    <SitePage
      group="Community"
      title="Community discussions"
      intro="Ask a question about a lease, compare your working or share a calculator tip."
      action={
        isLoaded &&
        (isSignedIn ? (
          <Link className="primary" href={discussions + '/new'}>
            <Plus size={17} aria-hidden />
            New discussion
          </Link>
        ) : (
          <CommunitySignIn label="Sign in to create a post" />
        ))
      }
    >
      <div className="site-panel discussion-list">
        <div className="discussion-tools">
          <label className="site-search">
            <Search size={18} aria-hidden />
            <input
              type="search"
              aria-label="Search recent discussions"
              placeholder="Search recent discussions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span role="status">
            {!loading &&
              !error &&
              posts.length > 0 &&
              (term
                ? matches.length + ' of ' + posts.length + ' discussions'
                : (posts.length === 50 ? 'Latest ' : '') +
                  posts.length +
                  ' discussion' +
                  (posts.length === 1 ? '' : 's'))}
          </span>
        </div>
        {loading ? (
          <p className="discussion-notice" role="status">
            Loading discussions…
          </p>
        ) : error ? (
          <LoadError
            retry={() => {
              setLoading(true);
              setError(false);
              setAttempt((a) => a + 1);
            }}
          />
        ) : !posts.length ? (
          <div className="discussion-notice">
            <MessageCircle size={28} aria-hidden />
            <h2>No discussions yet</h2>
            <p>Start with a question about your first lease schedule.</p>
          </div>
        ) : !matches.length ? (
          <div className="discussion-notice">
            <p>No recent discussions match your search.</p>
            <button className="secondary" type="button" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        ) : (
          <ul>
            {matches.map((post) => (
              <li key={post.id}>
                <Link
                  href={discussions + '/' + encodeURIComponent(post.id)}
                  aria-labelledby={'post-' + post.id}
                >
                  <MessageCircle size={20} aria-hidden />
                  <div>
                    <h2 id={'post-' + post.id}>{post.title}</h2>
                    <p>{post.content}</p>
                    <Byline message={post} />
                  </div>
                  <ChevronRight size={19} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SitePage>
  );
}
