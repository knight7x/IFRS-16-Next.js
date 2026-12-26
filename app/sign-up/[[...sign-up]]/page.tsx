import { SignUp } from '@clerk/nextjs';

export default function Page() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY)
    return <div className="p-10 text-center">Account access is currently unavailable.</div>;
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0d1117',
      }}
    >
      <SignUp fallbackRedirectUrl="/" signInFallbackRedirectUrl="/" />
    </div>
  );
}
