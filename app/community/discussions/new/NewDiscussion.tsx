'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Send } from 'lucide-react';
import { useUser } from '@/components/Account';
import { SitePage } from '@/components/SitePage';
import MessageField from '@/components/MessageField';
import { communityHint, CommunitySignIn, discussions } from '../shared';

export default function NewDiscussion() {
  const { isLoaded, isSignedIn, user } = useUser();
  return (
    <SitePage group="Community" title="New discussion" back={['Discussions', discussions]}>
      {!isLoaded ? (
        <p role="status" className="site-panel site-padding">
          Checking sign-in…
        </p>
      ) : !isSignedIn ? (
        <div className="site-panel site-padding discussion-notice">
          <p>Sign in to start a public discussion.</p>
          <CommunitySignIn label="Sign in" />
          <Link href={discussions} className="guide-link">
            Back to discussions
          </Link>
        </div>
      ) : (
        <PostForm key={user?.id} />
      )}
    </SitePage>
  );
}

function PostForm() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const ready = !!(title.trim() && content.trim() && !submitting);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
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
        router.push(discussions);
        return;
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create post.');
      }
    } catch {
      setError('An unexpected error occurred.');
    }
    setSubmitting(false);
  };

  return (
    <div className="compose-grid site-rim">
      <form className="site-panel site-padding site-form" onSubmit={handleSubmit}>
        <div className="site-field">
          <label htmlFor="title">Discussion title</label>
          <input
            id="title"
            required
            maxLength={200}
            disabled={submitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-describedby="title-limit"
          />
          <span id="title-limit" className="message-hint">
            {title.length} / 200
          </span>
        </div>
        <MessageField
          label="Details"
          value={content}
          onChange={setContent}
          limit={3000}
          hint={communityHint}
          disabled={submitting}
          rows={8}
        />
        {error && (
          <p role="alert" className="site-error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="primary" type="submit" disabled={!ready}>
            <Send size={17} aria-hidden />
            {submitting ? 'Posting…' : 'Create post'}
          </button>
          <Link className="secondary" href={discussions}>
            Cancel
          </Link>
        </div>
      </form>
      <aside className="site-panel site-padding site-advice">
        <h2>
          <BookOpen size={21} aria-hidden />
          Writing a clear question
        </h2>
        <p>
          Give the payment amount, frequency and timing. Explain which figure you’re checking and how you
          arrived at your answer.
        </p>
        <hr />
        <h2>Found a problem?</h2>
        <Link className="guide-link" href="/feedback?topic=findings">
          Send a calculation finding
        </Link>
      </aside>
    </div>
  );
}
