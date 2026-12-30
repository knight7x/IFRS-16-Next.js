import { SignIn } from '@clerk/nextjs';
import { AccountPage } from '@/components/AccountPage';

export const metadata = { title: 'Sign in | LeaseAccounting' };

export default function Page() {
  return (
    <AccountPage title="Sign in">
      <SignIn fallbackRedirectUrl="/" signUpFallbackRedirectUrl="/" />
    </AccountPage>
  );
}
