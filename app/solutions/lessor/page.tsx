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
          'Assess the transfer of substantially all ownership risks and rewards at inception. Use Classification & reporting to record the indicators and your judgement. Reassess classification on modification. Assess land and building components separately where required.',
        ],
        [
          'Finance leases',
          'Enter the implicit rate or calculate it from fair value and eligible initial direct costs. The calculator discounts contractual receipts and the residual, then removes any commencement receipt from the opening receivable.',
        ],
        [
          'Residual values',
          'For an expected asset return worth 5,000 with a guaranteed floor of 3,000, enter 3,000 guaranteed and 2,000 unguaranteed. If the asset comes back worth 2,000, the guarantor pays 1,000 and the remaining shortfall is 2,000. The maturity reconciliation shows the discounted unguaranteed portion separately.',
        ],
        [
          'Manufacturers and dealers',
          'Enter the inventory cost, fair value and market rate. The calculation caps sales revenue at fair value and removes the discounted unguaranteed residual from the cost of sales. Selling costs are expensed at commencement.',
        ],
        [
          'Operating leases',
          'Keep the underlying asset on the balance sheet. Amortise initial direct costs in line with rental income. Choose straight-line or reducing-balance depreciation for a depreciable asset. Indefinite-life land and IAS 40 investment property measured at fair value have separate options.',
        ],
        [
          'Lease changes',
          'A qualifying additional asset gets a separate schedule. If a finance lease would have been operating on the modified terms at inception, the new asset starts at the preceding net investment. For a continuing financial asset the revised cash flows use the original effective interest rate. The change is recognised immediately. An operating modification carries forward prepaid or accrued rent.',
        ],
        [
          'Stepped payments',
          'Choose Operating · rent-free year under Load example. Fixed receipts of 0, 10,000 and 15,000 give average annual income of 8,333.33 before incentives. The journal allocates the remaining cent so total rent is exactly 25,000.',
        ],
      ]}
    />
  );
}
