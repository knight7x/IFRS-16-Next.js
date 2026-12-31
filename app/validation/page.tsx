import { ActionLink, SitePage } from '@/components/SitePage';
import ValidationCentre from '@/components/ValidationCentre';
import { publicMetadata } from '@/lib/seo';
import { validationReport } from '@/lib/validationReport';
import './validation.css';

export const metadata = publicMetadata('/validation');

export default function ValidationPage() {
  const report = validationReport();
  return (
    <SitePage
      group="Validation"
      title="IFRS 16 validation centre"
      intro="Compare published figures with calculator results, then open the lease to trace the journal entries."
      action={<ActionLink href="/">Open calculator</ActionLink>}
    >
      <ValidationCentre report={report} />
    </SitePage>
  );
}
