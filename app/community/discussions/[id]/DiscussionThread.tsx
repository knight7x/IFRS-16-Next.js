'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Send, Trash2 } from 'lucide-react';
import { useUser } from '@/components/Account';
import { SitePage } from '@/components/SitePage';
import MessageField from '@/components/MessageField';
import {
  Byline,
  communityHint,
  CommunitySignIn,
  discussions,
  LoadError,
  type Message,
  type Post,
} from '../shared';

export default function DiscussionThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useUser();
  return <Thread key={JSON.stringify([id, user?.id])} postId={encodeURIComponent(id)} />;
}

function Thread({ postId }: { postId: string }) {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const [post, setPost] = useState<(Post & { canDelete: boolean }) | null>(null);
  const [replies, setReplies] = useState<Message[]>([]);
  const [status, setStatus] = useState<'loading' | 'missing' | 'failed' | 'ready'>('loading');
  const [attempt, retry] = useState(0);
  const [published, setPublished] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [replyContent, setReplyContent] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const base = '/api/community/posts/' + postId;
        const [question, answers] = await Promise.all([
          fetch(base, { signal }),
          fetch(base + '/replies', { signal }),
        ]);
        if (signal.aborted) return;
        if (question.status === 404) {
          setStatus('missing');
          return;
        }
        if (!question.ok || !answers.ok) throw new Error('Load failed');
        const [record, list] = await Promise.all([question.json(), answers.json()]);
        if (signal.aborted) return;
        setPost(record);
        setReplies(list);
        setStatus('ready');
      } catch {
        if (!signal.aborted) setStatus('failed');
      }
    }
    void load();
    return () => controller.abort();
  }, [postId, attempt]);

  const handleDelete = async () => {
    if (!isLoaded || !isSignedIn || !post?.canDelete || deleting || replySubmitting) return;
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
        router.push(discussions);
      } else {
        const data = await res.json();
        setDeleteError(data.error || 'Failed to delete post.');
        setDeleting(false);
      }
    } catch {
      setDeleteError('An unexpected error occurred.');
      setDeleting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !isSignedIn || deleting || replySubmitting || !replyContent.trim()) return;
    setPublished(false);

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
        setReplies((current) => [...current, data]);
        setPublished(true);
        setReplyContent('');
      } else {
        setReplyError(data.error || 'Failed to create reply.');
      }
    } catch {
      setReplyError('An unexpected error occurred.');
    } finally {
      setReplySubmitting(false);
    }
  };

  return (
    <SitePage back={['Discussions', discussions]} group="Community" title={post?.title || 'Discussion'}>
      <div className="site-panel site-padding thread">
        {status === 'loading' ? (
          <p role="status">Loading discussion…</p>
        ) : status === 'missing' ? (
          <div className="discussion-notice">
            <p>Post not found.</p>
            <Link href={discussions} className="secondary">
              Back to discussions
            </Link>
          </div>
        ) : status === 'failed' ? (
          <LoadError
            retry={() => {
              setStatus('loading');
              retry((a) => a + 1);
            }}
          />
        ) : (
          post && (
            <>
              <article>
                <Byline message={post} />
                <p className="message-body">{post.content}</p>
                {isLoaded && isSignedIn && post.canDelete && (
                  <button
                    type="button"
                    className="delete-post"
                    onClick={handleDelete}
                    disabled={deleting || replySubmitting}
                  >
                    <Trash2 size={16} aria-hidden />
                    {deleting ? 'Deleting…' : 'Delete post'}
                  </button>
                )}
                {deleteError && (
                  <p role="alert" className="site-error">
                    {deleteError}
                  </p>
                )}
              </article>
              <section>
                <h2>Replies ({replies.length})</h2>
                {replies.length ? (
                  <ol>
                    {replies.map((reply) => (
                      <li key={reply.id}>
                        <Byline message={reply} />
                        <p className="message-body">{reply.content}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">No replies yet.</p>
                )}
              </section>
              {isLoaded &&
                (isSignedIn ? (
                  <form className="site-form" onSubmit={handleReplySubmit}>
                    <MessageField
                      label="Your reply"
                      value={replyContent}
                      limit={3000}
                      rows={4}
                      hint={communityHint}
                      disabled={replySubmitting || deleting}
                      onChange={(value) => {
                        setReplyContent(value);
                        setPublished(false);
                      }}
                    />
                    {replyError && (
                      <p role="alert" className="site-error">
                        {replyError}
                      </p>
                    )}
                    <div className="form-actions">
                      <button
                        type="submit"
                        className="primary"
                        disabled={!replyContent.trim() || replySubmitting || deleting}
                      >
                        <Send size={16} aria-hidden />
                        {replySubmitting ? 'Posting…' : 'Reply'}
                      </button>
                      <span role="status">{published && 'Reply posted.'}</span>
                    </div>
                  </form>
                ) : (
                  <div className="reply-access">
                    <CommunitySignIn label="Sign in to reply" />
                  </div>
                ))}
            </>
          )
        )}
      </div>
    </SitePage>
  );
}
