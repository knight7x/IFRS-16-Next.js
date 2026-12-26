import Guide from '@/components/Guide';

export const metadata = {
  title: 'Sale and leaseback accounting | LeaseAccounting',
  description:
    'Start with the IFRS 15 control assessment. Your conclusion determines whether the seller-lessee recognises a disposal or records financing.',
};

export default function Page() {
  return (
    <Guide
      group="Solutions"
      title={'Sale and leaseback accounting'}
      intro={
        'Start with the IFRS 15 control assessment. Your conclusion determines whether the seller-lessee recognises a disposal or records financing.'
      }
      mode="saleandleaseback"
      reference={
        'IFRS 16, paragraphs 98–103, including paragraph 102A. Apply the IFRS 15 transfer-of-control criteria.'
      }
      sections={[
        [
          'Does the transfer qualify as a sale?',
          'Assess the contract, including repurchase rights, before choosing the answer. A failed sale keeps the original asset on the books and recognises a financial liability. The financing schedule assumes the entered repayments settle the full proceeds.',
        ],
        [
          'Measure the retained right',
          'For a qualifying sale, the calculator estimates the fraction retained using the present value of fixed leaseback payments adjusted to market terms, divided by asset fair value. Multiply that proportion by the previous carrying amount to measure the right-of-use asset.',
        ],
        [
          'Below-market proceeds',
          'An asset with a carrying amount of 80,000 and a fair value of 100,000 sells for 90,000. The 10,000 shortfall is prepaid rent. If the present value of future rent is 24,868.52, the retained right is about 34.87% and the gain on the transferred rights is 13,026.30.',
        ],
        [
          'Above-market proceeds',
          'The excess over fair value is additional financing. The schedule separates the financing and lease components using the same rate and proportionate fixed repayments. Review the assumed allocation against your financing terms.',
        ],
        [
          'Limits of the calculation',
          'Use this model where the sale price difference is the more readily determinable adjustment. Variable payments, independent financing rates and buyer-lessor entries require a separate assessment.',
        ],
      ]}
    />
  );
}
