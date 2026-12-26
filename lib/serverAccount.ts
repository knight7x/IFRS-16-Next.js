import { auth } from '@clerk/nextjs/server';

export async function accountId() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) return null;
  return (await auth()).userId;
}
