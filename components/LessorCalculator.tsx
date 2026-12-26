import { Field, Options, PaymentTerms, RateBasis, Toggle, useFormData } from './Fields';
export default function LessorCalculator() {
  const { data: d } = useFormData();
  const op = d.classification === 'operating',
    dealer = d.lessorType === 'dealer',
    reducing = d.depreciationMethod === 'Reducing Balance';
  return (
    <>
      <div className="fields">
        <Field
          name="classification"
          label="Lease classification"
          options={{ finance: 'Finance lease', operating: 'Operating lease' }}
        />
        {!op && (
          <Field
            name="lessorType"
            label="Lessor type"
            options={{ financier: 'Financier', dealer: 'Manufacturer or dealer' }}
          />
        )}
        <div className="col-span-full">
          <Toggle name="useCustomSchedule">Enter stepped or rent-free payments</Toggle>
        </div>
        <PaymentTerms />
        {op ? (
          <>
            <Field name="assetCost" label="Underlying asset cost" />
            <Field name="residualValue" label="Asset residual value" />
            <Field
              name="depreciationMethod"
              label="Depreciation"
              options={{ 'Straight-Line': 'Straight-line', 'Reducing Balance': 'Reducing balance' }}
            />
            <Field
              name="usefulLife"
              label={reducing ? 'Annual depreciation (%)' : 'Useful life (years)'}
              placeholder="Required"
            />
            <Field name="operatingIdc" label="Initial direct costs" />
            {d.useCustomSchedule !== 'true' && (
              <Field name="rentEscalation" label="Annual rent increase (%)" />
            )}
            <Field name="leaseIncentives" label="Incentives paid at start" />
            <p className="hint col-span-full">
              Income is spread evenly over the lease. Direct costs are amortised over the same term.
            </p>
          </>
        ) : (
          <>
            {!dealer && (
              <Field
                name="rateMode"
                label="Implicit rate"
                options={{ input: 'Enter the rate', solve: 'Calculate from fair value' }}
              />
            )}
            {dealer ? (
              <>
                <Field name="dealerCost" label="Inventory cost" placeholder="Required" />
                <Field name="marketRate" label="Market rate (% p.a.)" placeholder="Required" />
              </>
            ) : (
              d.rateMode !== 'solve' && (
                <Field name="implicitRate" label="Implicit rate (% p.a.)" placeholder="Required" />
              )
            )}
            {(dealer || d.rateMode !== 'solve') && <RateBasis />}
            <Field
              name="fairValue"
              label={dealer || d.rateMode === 'solve' ? 'Asset fair value' : 'Fair value check (optional)'}
              placeholder={dealer || d.rateMode === 'solve' ? 'Required' : 'Optional'}
            />
          </>
        )}
      </div>
      {!op && (
        <Options title="Residual values & direct costs" open={!!(d.urv || d.grv || d.idc)}>
          <Field name="grv" label="Guaranteed residual" />
          <Field name="urv" label="Unguaranteed residual" />
          <Field name="idc" label={dealer ? 'Selling costs' : 'Initial direct costs'} />
        </Options>
      )}
    </>
  );
}
