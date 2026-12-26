import Guide from '@/components/Guide';

export const metadata = {
  title: 'Lessor accounting under IFRS 16 | LeaseAccounting',
  description:
    'Choose the appropriate classification at inception. The finance lease schedule measures the receivable. The operating lease schedule tracks rent and depreciation.',
};

export default function Page() {
  return (
    <Guide
      group="Solutions"
      title={'Lessor accounting under IFRS 16'}
      intro={
        'Choose the appropriate classification at inception. The finance lease schedule measures the receivable. The operating lease schedule tracks rent and depreciation.'
      }
      mode="lessor"
      reference={'IFRS 16, paragraphs 61–97 and Appendix A.'}
      sections={[
        [
          'Classify the contract',
          'A finance lease transfers substantially all risks and rewards of ownership. Consider the full contract, including options and residual exposure. Select operating lease for other arrangements.',
        ],
        [
          'Finance leases',
          'Enter the implicit rate or calculate it from fair value and eligible initial direct costs. The calculator discounts contractual receipts and the residual, then removes any commencement receipt from the opening receivable.',
        ],
        [
          'Residual values',
          'Enter the guaranteed and unguaranteed portions separately. The final residual appears as a settlement in the schedule. The maturity analysis separates the unguaranteed residual from contractual payments.',
        ],
        [
          'Manufacturers and dealers',
          'Enter the inventory cost, fair value and market rate. The calculation caps sales revenue at fair value and removes the discounted unguaranteed residual from the cost of sales. Selling costs are expensed at commencement.',
        ],
        [
          'Operating leases',
          'The underlying asset stays on the balance sheet. Choose straight-line or reducing-balance depreciation and enter the residual floor. Direct costs are spread over the lease on the same basis as rental income.',
        ],
        [
          'Stepped payments',
          'To model a rent-free first year followed by two annual instalments, select stepped payments and enter 0, 10000, 15000. Income for an operating lease is 8,333.33 per year before incentives.',
        ],
      ]}
    />
  );
}
