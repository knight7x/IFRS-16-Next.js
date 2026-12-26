import Guide from '@/components/Guide';

export const metadata = {
  title: 'Practise IFRS 16 calculations | LeaseAccounting',
  description:
    'Check your exam workings by comparing the payment dates, asset cost and journal entries one step at a time.',
};

export default function Page() {
  return (
    <Guide
      group="Capabilities"
      title={'Practise IFRS 16 calculations'}
      intro={
        'Check your exam workings by comparing the payment dates, asset cost and journal entries one step at a time.'
      }
      mode="lessee"
      reference={'IFRS 16, paragraphs 22–38. Confirm your examination rules before using external tools.'}
      sections={[
        [
          'Start with the timeline',
          'Load the lessee example and identify which payments have already been made. Draw a payment at time zero for advance rent. Count only future instalments in the liability.',
        ],
        [
          'Switch to arrears',
          'For three payments of 10,000 at 10%, the initial liability is 24,868.52 in arrears and 17,355.37 in advance. In the advance case the first payment is part of asset cost.',
        ],
        [
          'Check the first entry',
          'Compare the debit to the right-of-use asset with the credit to the lease liability and cash. Add one incentive or direct cost and see which balance changes.',
        ],
        [
          'Try a modification',
          'Make the effective date the start of year two. Compare a change in CPI with a change in the lease term and explain the choice of rate before opening the revised schedule.',
        ],
      ]}
    />
  );
}
