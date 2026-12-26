import Guide from '@/components/Guide';

export const metadata = {
  title: 'Lessee accounting under IFRS 16 | LeaseAccounting',
  description:
    'Calculate the liability for unpaid lease payments, then build the right-of-use asset and a dated journal for each period.',
};

export default function Page() {
  return (
    <Guide
      group="Solutions"
      title={'Lessee accounting under IFRS 16'}
      intro={
        'Calculate the liability for unpaid lease payments, then build the right-of-use asset and a dated journal for each period.'
      }
      mode="lessee"
      reference={'IFRS 16, paragraphs 5–8, 22–46 and 51–60.'}
      sections={[
        [
          'What belongs in the opening liability?',
          'Use the present value of payments still outstanding when the asset becomes available. Use the implicit rate when readily determinable. Otherwise use the incremental borrowing rate. An advance paid at commencement enters the asset cost directly.',
        ],
        [
          'Worked example',
          'A three-year lease starts on 1 January 2026. The lessee pays 10,000 at the beginning of each year. At 10%, the two outstanding payments have a present value of 17,355.37. The first 10,000 brings the initial asset to 27,355.37 before other adjustments.\nSelect Load example in the Lessee tab to inspect the journal and the interest charge of 1,735.54 for 2026.',
        ],
        [
          'Adjust the right-of-use asset',
          'Include qualifying direct costs and the present value of the restoration obligation. Deduct incentives received. Enter the expected guarantee payment and include a purchase price only when exercise is reasonably certain.',
        ],
        [
          'Choose the depreciation period',
          'Use the shorter of the lease term and the useful life of the right of use, unless ownership transfers or purchase is reasonably certain. In that case enter the useful life of the underlying asset.',
        ],
        [
          'Changes and exemptions',
          'The form accepts one change at a period boundary. Choose a separate lease only when both criteria in paragraph 44 are met. Eligible short-term and low-value leases have an expense-only option.',
        ],
        [
          'Review the output',
          'Read the schedule and dated entries as a guest. Sign in to export a workbook or prepare a reporting-date extract.',
        ],
      ]}
    />
  );
}
