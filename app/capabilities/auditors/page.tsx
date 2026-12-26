import Guide from '@/components/Guide';

export const metadata = {
  title: 'Review a lease schedule | LeaseAccounting',
  description:
    'Recalculate a contract independently and identify the assumptions behind the reported balance.',
};

export default function Page() {
  return (
    <Guide
      group="Capabilities"
      title={'Review a lease schedule'}
      intro={'Recalculate a contract independently and identify the assumptions behind the reported balance.'}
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
          'Trace the opening amount to unpaid cash flows. Add interest, deduct settled payments and inspect the final settlement. Compare a modification with the carrying amounts immediately before the change.',
        ],
        [
          'Review the extract',
          'Use the signed-in workbook and disclosures to check the next twelve months, maturity bands and depreciation. Retain contract evidence and document judgements separately.',
        ],
      ]}
    />
  );
}
