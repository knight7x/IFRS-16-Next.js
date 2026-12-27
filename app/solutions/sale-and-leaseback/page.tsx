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
          'Assess the contract, including repurchase rights, before choosing the answer. A failed sale keeps the original asset on the books and recognises a financial liability. The buyer recognises a financial asset. The schedule solves for the interest rate using the proceeds, repayments and any final balloon.',
        ],
        [
          'Identify off-market terms',
          'Use whichever difference is more readily determinable. Compare cash proceeds with asset fair value, or compare the present values of contractual and market rent on the same dates. The rent comparison infers the adjusted sale proceeds.',
        ],
        [
          'Measure the retained right',
          'The calculator divides the value of retained use by the adjusted asset value. Retained use includes prepaid rent and the present value of expected leaseback payments after removing extra financing. For variable rent you can supply an independent percentage. Apply the retained share to the old carrying amount to calculate the right-of-use asset. Only the transferred share of the gain or loss enters profit or loss.',
        ],
        [
          'Below-market proceeds',
          'An asset with a carrying amount of 80,000 and a fair value of 100,000 sells for 90,000. The 10,000 shortfall is prepaid rent. If the present value of future rent is 24,868.52, the retained right is about 34.87% and the gain on the transferred rights is 13,026.30.',
        ],
        [
          'Above-market proceeds',
          'The excess over fair value creates additional financing. A constant share of each fixed payment services that loan. With the asset fair value benchmark you can enter a separate financing rate. Review the payment split against the contract.',
        ],
        [
          'Variable payments after the sale',
          'For turnover or usage rent, compare two approaches illustrated by IFRS 16 Example 25. Expected payments follow the estimates at transfer. Equal payments spread the scheduled amount evenly. Both schedules discount to the opening liability. The difference between actual cash and the scheduled payment enters profit or loss. Replace forecasts before posting.',
        ],
        [
          'Buyer and seller records',
          'Choose the buyer classification independently. An operating lease keeps the asset on the books and spreads fixed rent, including prepaid rent, over the term. A finance lease uses the implicit yield on fixed receipts and the residual. Open Buyer journal to compare cash with the seller entries.',
        ],
        [
          'Leaseback changes and limits',
          'A fixed, seller-only schedule supports one index reset, change in rent, partial surrender or full termination at the start of a later period. Separate financing continues. Variable rent is payable in arrears. Assess irregular dates, additional costs, taxes, impairment and more complex changes separately.',
        ],
      ]}
    />
  );
}
