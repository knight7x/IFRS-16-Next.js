import Link from 'next/link';

export default function Wordmark({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="wordmark">
      <svg viewBox="0 0 34 36" width="31" height="33" fill="var(--accent)" aria-hidden>
        <path d="M0 7 17 0 34 7 17 14Z" />
        <path d="M0 12 17 19 34 12V18L17 25 0 18Z" fill="var(--mark)" />
        <path d="M0 23 17 30 34 23V29L17 36 0 29Z" />
      </svg>
      LeaseAccounting
    </Link>
  );
}
