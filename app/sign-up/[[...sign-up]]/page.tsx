import { SignUp } from '@clerk/nextjs';
import { AccountPage } from '@/components/AccountPage';

export const metadata = {
  robots: { index: false, follow: true },
  title: 'Create an account | LeaseAccounting',
};

export default function Page() {
  return (
    <AccountPage title="Create an account">
      <SignUp fallbackRedirectUrl="/" signInFallbackRedirectUrl="/" />
    </AccountPage>
  );
}
