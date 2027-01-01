import Guide from '@/components/Guide';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/capabilities/accountants');

export default function Page() {
  return (
    <Guide
      group="Finance teams"
      title="Prepare lease entries for the close"
      intro={
        'Reconcile rent to the bank statement, interest to the ledger and depreciation to the asset register. Work through one lease at a time.'
      }
      mode="lessee"
      reference={'IFRS 16, paragraphs 29–38 and 47–60.'}
      sections={[
        [
          'Set the reporting date',
          'Use the same lease reference as the ledger. Set the reporting date, then compare the opening liability and right-of-use asset with the prior close. Check the first rent date before calculating interest.',
        ],
        [
          'Review the journal',
          'Select a period and open its journal entries. Check rent against the payment record and trace interest and depreciation to their schedules. At commencement, check incentives, eligible direct costs and any restoration estimate separately.',
        ],
        [
          'Reconcile the year',
          'Sign in to generate a rolling annual extract. Partial periods use actual days. The contractual maturity analysis uses payment dates and reconciles the undiscounted amounts to the carrying amount.',
        ],
        [
          'Save a workpaper',
          'Sign in and choose Formula workpaper to trace the payment schedule and check each journal entry. Choose Values only to keep a fixed copy. If the contract changes, update the calculator and export again. Keep the signed lease, rate support and explanations of any adjustments with the workbook.',
        ],
      ]}
    />
  );
}
