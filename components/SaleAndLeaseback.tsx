import { Field, PaymentTerms, RateBasis, useFormData } from './Fields';
export default function SaleAndLeaseback() {
  const { data: d } = useFormData();
  const sale = d.saleStatus !== 'financing';
  return (
    <div className="fields">
      <Field
        wide
        name="saleStatus"
        label="Does the transfer qualify as a sale under IFRS 15?"
        options={{ sale: 'Yes, control transfers', financing: 'No, treat as financing' }}
      />
      <Field name="nbv" label="Asset carrying amount" placeholder="Required" />
      <Field name="salePrice" label="Proceeds received" placeholder="Required" />
      {sale && <Field name="fairValue" label="Asset fair value" placeholder="Required" />}
      <PaymentTerms sale />
      {sale && (
        <>
          <Field
            name="rateSource"
            label="Discount rate source"
            options={{ ibr: 'Incremental borrowing rate', implicit: 'Implicit rate' }}
          />
          <Field
            name={d.rateSource === 'implicit' ? 'implicitRate' : 'marketIbr'}
            label="Annual discount rate (%)"
            placeholder="Required"
          />
          <RateBasis />
        </>
      )}
      <p className="hint col-span-full">
        {sale
          ? 'Fixed payments only. This model assumes the difference between proceeds and fair value is the more readily determinable adjustment.'
          : 'Financing only. Enter all fixed repayments. The effective rate is derived from these cash flows.'}
      </p>
    </div>
  );
}
