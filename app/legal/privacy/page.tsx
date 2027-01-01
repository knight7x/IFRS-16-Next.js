import { PolicyPage } from '@/components/ReadingPage';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/legal/privacy');

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage page="privacy">
      <p>Updated 1 January 2027</p>

      <section>
        <h2>What data we collect</h2>
        <p>
          Guest calculations run in the browser. If you sign in, Clerk manages your account and
          authentication. We associate saved calculation inputs with your account ID.
        </p>
      </section>

      <section>
        <h2>Calculations</h2>
        <p>
          Each time you calculate while signed in, the site sends the entity name, currency, dates and other
          inputs to a database for your calculation history. History shows your last ten saved calculations.
          You can rename lease references or delete individual records in History. Repeating the latest
          identical inputs does not create a second record. Notes entered on the Disclosures tab only appear
          in the current report and its exports. Clearing the form removes browser drafts and leaves saved
          history in place. Earlier versions also stored results and could store guest calculations.
        </p>
      </section>

      <section>
        <h2>Lease portfolios and saved versions</h2>
        <p>
          When you choose Save to portfolio or Save version, we store the portfolio name, entity,
          currency, lease reference, calculator inputs, version note and save time with your account in Neon.
          These copies stay separate from the ten recent calculations. Restoring an earlier version creates
          a new copy. The site recalculates amounts when you open a version.
        </p>
        <p>
          Archiving keeps the lease and its versions. To delete them, go to History, open Portfolios,
          archive the lease, then choose Delete in Archived and confirm. You can delete an empty portfolio.
          Manage any copies in Recent, your open drafts and your downloaded files separately.
        </p>
      </section>

      <section>
        <h2>Discussions and feedback</h2>
        <p>
          Community posts and replies are public and include a display name. Feedback sends your email
          address, category and message to the site operator. Leave out confidential contract details.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>We use essential sign-in cookies and browser storage for your theme, storage notice and drafts.</p>
      </section>

      <section>
        <h2>Third-party services</h2>
        <p>
          The application uses Vercel for hosting, Clerk for accounts, Neon for database storage and Resend
          for feedback delivery. These providers process data needed to operate those services.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          Use the contact below to request access, correction or deletion of your information. Include enough
          detail to identify your account without sending passwords or financial records.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          <a href="mailto:mlkabrar3@gmail.com?subject=Privacy%20Policy%20Inquiry">mlkabrar3@gmail.com</a>
        </p>
      </section>
    </PolicyPage>
  );
}
