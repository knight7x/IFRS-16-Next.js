import Guide from '@/components/Guide';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/capabilities/auditors');

export default function Page() {
  return (
    <Guide
      group="Audit firms"
      title="Review a client’s lease schedule"
      intro={'Recalculate a lease from the signed contract. Compare the schedule with the client’s records and investigate the first period where the figures differ.'}
      mode="lessee"
      reference={'IFRS 16, paragraphs 18–21, 26–28, 36–46 and 51–60.'}
      sections={[
        [
          'Trace the contract',
          'Match the commencement date to when the asset was available, and reconcile the enforceable term, options, payment dates and incentives to supporting records.',
        ],
        [
          'Check the rate',
          'Confirm whether the quoted rate is nominal or effective. Verify the basis and date of the rate independently. The calculator cannot establish whether an incremental borrowing rate is supportable.',
        ],
        [
          'Reconcile the balance',
          'Start with unpaid lease payments at commencement. For each period, reconcile the opening liability, interest, payments and any remeasurement to the closing balance. If a lease changes, compare the carrying amounts immediately before and after the effective date.',
        ],
        [
          'Review the extract',
          'Sign in and export a formula workpaper. Check a payment against the contract, trace its present value and review the journal checks. Use the disclosure workbook to trace totals to individual leases. Retain contract evidence and document judgements separately.',
        ],
      ]}
    />
  );
}
