import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const configured = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;
const protect = clerkMiddleware({
  authorizedParties: [
    'https://leaseaccounting.software',
    'https://www.leaseaccounting.software',
    ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000'] : []),
  ],
});
export default configured ? protect : () => NextResponse.next();
export const config = {
  matcher: [
    '/((?!_next|robots\\.txt$|sitemap\\.xml$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/__clerk/:path*',
    '/(api|trpc)(.*)',
  ],
};
