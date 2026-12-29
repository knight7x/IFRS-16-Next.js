'use client';
import { createContext, useContext, type ReactNode } from 'react';
import {
  useUser as useClerkUser,
  SignInButton as ClerkButton,
  SignUpButton,
  UserButton,
} from '@clerk/nextjs';

const account = createContext<{
  isLoaded: boolean;
  isSignedIn: boolean;
  user?: { id: string };
  enabled: boolean;
}>({
  isLoaded: true,
  isSignedIn: false,
  enabled: false,
});
export const useUser = () => useContext(account);
export function ConnectedAccount({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, user } = useClerkUser();
  return (
    <account.Provider value={{ isLoaded, isSignedIn: !!isSignedIn, user: user ?? undefined, enabled: true }}>
      {children}
    </account.Provider>
  );
}
export function SignInButton({ children }: { children: ReactNode; mode?: 'modal' }) {
  return useUser().enabled ? (
    <ClerkButton mode="modal">{children}</ClerkButton>
  ) : (
    <span className="text-sm">Sign-in unavailable in this environment</span>
  );
}
export function AccountMenu() {
  const { enabled, isLoaded, isSignedIn } = useUser();
  if (!enabled) return <span className="text-sm muted">Guest mode</span>;
  if (!isLoaded) return null;
  return isSignedIn ? (
    <UserButton />
  ) : (
    <>
      <SignUpButton mode="modal">
        <button type="button" className="nav-register">Create account</button>
      </SignUpButton>
      <ClerkButton mode="modal">
        <button type="button" className="nav-sign-in">Sign in</button>
      </ClerkButton>
    </>
  );
}
export function Locked({ title, description }: { title: string; description: string }) {
  return (
    <section className="panel p-9 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mx-auto max-w-lg my-4 muted">{description}</p>
      <SignInButton>
        <button className="primary">Sign in</button>
      </SignInButton>
    </section>
  );
}
