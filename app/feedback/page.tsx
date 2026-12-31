import { Suspense } from 'react';
import { SitePage } from '@/components/SitePage';
import FeedbackForm from './FeedbackForm';

export const metadata = {
  robots: { index: false, follow: true },
  title: 'Feedback | LeaseAccounting',
  description: 'Report a calculation issue, request a feature or contact the LeaseAccounting team.',
};

export default function FeedbackPage() {
  return (
    <SitePage group="Contact" title="Send feedback" intro="Choose a topic and tell us how we can help.">
      <Suspense
        fallback={
          <p className="site-panel site-padding" role="status">
            Loading feedback form…
          </p>
        }
      >
        <FeedbackForm />
      </Suspense>
    </SitePage>
  );
}
