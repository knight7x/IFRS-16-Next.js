import { SignInButton } from '@/components/Account';
import { ArrowRight, RefreshCw } from 'lucide-react';

export const discussions = '/community/discussions';
export const communityHint =
  'Posts and replies are public. Use sample figures and leave out links and confidential details.';

export type Message = { id: string; userName: string; content: string; createdAt: string };
export type Post = Message & { title: string };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export function Byline({ message }: { message: Message }) {
  return (
    <div className="byline">
      <strong>{message.userName}</strong>
      <time dateTime={message.createdAt}>{dateFormat.format(new Date(message.createdAt))}</time>
    </div>
  );
}

export function CommunitySignIn({ label }: { label: string }) {
  return (
    <SignInButton mode="modal">
      <button className="primary" type="button">
        {label}
        <ArrowRight size={17} aria-hidden />
      </button>
    </SignInButton>
  );
}

export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="discussion-notice">
      <p role="alert">We couldn’t load the discussion. Please try again.</p>
      <button type="button" className="secondary" onClick={retry}>
        <RefreshCw size={16} aria-hidden />
        Try again
      </button>
    </div>
  );
}
