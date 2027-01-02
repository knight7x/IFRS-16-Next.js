import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/dm-sans/index.css';
import '@fontsource-variable/manrope/index.css';
import './globals.css';
import './reports.css';
import './workspace.css';
import './glass.css';
import './footer.css';
import './inspection.css';
import './review.css';
import './site.css';
import './dashboard.css';
import './practice.css';
import './portfolio.css';
import './plan-preview.css';
import GlassWaves from '@/components/GlassWaves';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ConnectedAccount } from '@/components/Account';
import { siteName, siteOrigin } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: siteName,
  title: siteName,
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const shell = (
    <>
      <GlassWaves />
      <a className="skip-link non-printable" href="#main-content">
        Skip to content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="min-h-[70vh]">
        {children}
      </main>
      <Footer />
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
          <ClerkProvider
            appearance={{
              variables: {
                colorPrimary: 'var(--account-action)',
                colorPrimaryForeground: '#ffffff',
                colorForeground: 'var(--text-primary)',
                colorMutedForeground: 'var(--text-secondary)',
                colorBackground: 'var(--bg-primary)',
                colorMuted: 'var(--bg-secondary)',
                colorInput: 'var(--input-fill,var(--bg-primary))',
                colorInputForeground: 'var(--text-primary)',
                colorNeutral: 'var(--text-primary)',
                colorRing: 'var(--accent)',
                colorBorder: 'var(--input-border)',
                fontFamily: 'var(--font-sans)',
              },
            }}
          >
            <ConnectedAccount>{shell}</ConnectedAccount>
          </ClerkProvider>
        ) : (
          shell
        )}
      </body>
    </html>
  );
}
