import { PolicyPage } from '@/components/ReadingPage';

export const metadata = {
  title: 'Terms of Use | LeaseAccounting.software',
  description: 'Terms of Use for LeaseAccounting.software.',
};

export default function TermsOfUsePage() {
  return (
    <PolicyPage page="terms">
      <ul>
        <li>The tool is provided free of charge for informational and educational purposes.</li>
        <li>
          Calculations are intended to assist with IFRS 16 compliance but do not constitute professional
          accounting advice.
        </li>
        <li>
          Users should verify outputs against the IFRS 16 standard and consult a qualified professional for
          material financial decisions.
        </li>
        <li>No warranty is given that outputs are free from error for every scenario.</li>
        <li>
          Users may not reproduce, resell, or commercially redistribute the tool or its output without
          permission.
        </li>
        <li>
          The underlying calculation engine and codebase are the intellectual property of
          LeaseAccounting.software.
        </li>
        <li>
          By using the tool, users accept that the outputs are reference tools and not certified financial
          statements.
        </li>
      </ul>
    </PolicyPage>
  );
}
