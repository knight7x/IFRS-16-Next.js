import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/dm-sans/index.css';
import '@fontsource-variable/manrope/index.css';
import './globals.css';
import './reports.css';
import './workspace.css';
import './glass.css';
import GlassWaves from '@/components/GlassWaves';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import { ConnectedAccount } from '@/components/Account';

export const metadata: Metadata = {
  title: 'IFRS 16 Lease Calculator | LeaseAccounting',
  description:
    'Calculate lease liabilities, right-of-use assets, lessor income and sale and leaseback entries. Review dated schedules and reporting extracts.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const shell = (
    <>
      <GlassWaves />
      <Header />
      <main className="min-h-[70vh]">{children}</main>
      <Footer />
      <CookieBanner />
    </>
  );
  const connected = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !!process.env.CLERK_SECRET_KEY;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.classList.toggle('dark',localStorage.theme==='dark')}catch{}",
          }}
        />
      </head>
      <body>
        {connected ? (
          <ClerkProvider>
            <ConnectedAccount>{shell}</ConnectedAccount>
          </ClerkProvider>
        ) : (
          shell
        )}
      </body>
    </html>
  );
}
