import Guide from '@/components/Guide';

export const metadata = {
  title: 'Branch leases and finance receivables | LeaseAccounting',
  description:
    'Review a branch property as lessee or an equipment contract as finance lessor. Each calculation covers one contract.',
};

export default function Page() {
  return (
    <Guide
      group="Capabilities"
      title={'Branch leases and finance receivables'}
      intro={
        'Review a branch property as lessee or an equipment contract as finance lessor. Each calculation covers one contract.'
      }
      mode="lessor"
      reference={'IFRS 16, paragraphs 44–46 and 61–80. Assess impairment separately under IFRS 9.'}
      sections={[
        [
          'Branch rent',
          'Use the Lessee tab for branch premises. Include extension periods only when exercise is reasonably certain. Enter rent per payment period and identify the payment timing.',
        ],
        [
          'Partial surrender',
          'Choose a scope decrease for surrendered space. Document the proportion removed and the basis for that proportion. The revised liability uses the remaining contractual cash flows.',
        ],
        [
          'Finance receivables',
          'For a financing contract, enter the implicit rate or derive it from the fair value, costs and receipts. Confirm the residual exposure and any guarantee coverage.',
        ],
        [
          'Portfolio review',
          'Give each contract a unique reference. In History, choose one version per lease for a single entity and currency to prepare a combined note. Review completeness, credit losses, collateral and other portfolio disclosures separately.',
        ],
      ]}
    />
  );
}
