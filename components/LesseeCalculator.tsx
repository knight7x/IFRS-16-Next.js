import { Field, Options, PaymentTerms, RateBasis, Toggle, useFormData } from './Fields';
import { changes } from '@/lib/workspace';

export default function LesseeCalculator() {
  const { data: d } = useFormData();
  const exempt = d.exemptionType !== 'none';
  const m = d.modType;
  const reducing = ['termination', 'mixed_modification'].includes(m);
  const full = reducing && Number(d.scopePct) === 100;
  const additional = m === 'scope_increase_separate';
  return (
    <>
      <div className="fields">
        <PaymentTerms lessee />
        {!exempt && (
          <>
            <Field name="ibr" label="Discount rate (% p.a.)" placeholder="e.g. 8.5" />
            <RateBasis />
          </>
        )}
        <Field
          name="exemptionType"
          label="Recognition"
          options={{
            none: 'ROU asset & liability',
            shortterm: 'Short-term exemption',
            lowvalue: 'Low-value exemption',
          }}
        />
      </div>
      {exempt ? (
        <div className="fields mt-4">
          <Field name="lesseeIncentives" label="Incentive received at start" />
          <p className="hint col-span-full">
            {d.exemptionType === 'shortterm'
              ? 'Use only for a term of 12 months or less with no purchase option.'
              : 'Confirm the underlying asset qualifies as low value when new.'}{' '}
            This model covers fixed rent and upfront incentives.
          </p>
        </div>
      ) : (
        <>
          <p className="hint mt-4">
            Use the rate implicit in the lease if readily determinable. Otherwise use the incremental
            borrowing rate. Enter 0 for a zero rate.
          </p>
          <Options
            title="Initial costs, incentives & purchase options"
            open={
              !!(
                d.purchaseOption ||
                d.grv ||
                d.lesseeIdc ||
                d.lesseeDismantling ||
                d.usefulLife ||
                d.lesseeIncentives ||
                d.ownershipTransfer === 'true'
              )
            }
          >
            <Field name="lesseeIdc" label="Initial direct costs" />
            <Field name="lesseeIncentives" label="Incentives received at start" />
            <Field name="lesseeDismantling" label="Restoration provision (PV)" />
            <Field
              name="grv"
              label="Expected guarantee payment"
              hint="Only the expected amount payable at expiry."
            />
            <Field
              name="purchaseOption"
              label="Purchase option price"
              hint="Include only if exercise is reasonably certain."
            />
            <Field
              name="usefulLife"
              label="Useful life (years)"
              hint="Required if the asset will be purchased or ownership transfers."
            />
            <div className="col-span-full">
              <Toggle name="ownershipTransfer">Ownership transfers at the end of the lease</Toggle>
            </div>
          </Options>
          <div className="option-row">
            <Toggle name="modified">Include a modification or reassessment</Toggle>
            {d.modified === 'true' && (
              <div className="fields mt-4">
                <Field wide name="modType" label="Type of change" options={changes} />
                <Field
                  name="modDate"
                  label="Effective date"
                  type="date"
                  hint="Use the first day of a later lease period, before rent is paid."
                />
                {reducing && (
                  <Field name="scopePct" label="Scope decrease (%)" hint="Use 100 for full termination." />
                )}
                {m === 'termination' && <Field name="penalty" label="Penalty paid immediately" />}
                {!full && (
                  <>
                    <Field
                      name="newPayment"
                      label={additional ? 'Additional payment' : 'Revised periodic payment'}
                      placeholder="Required"
                    />
                    {!['reassessment_cpi', 'reassessment_floating'].includes(m) && (
                      <Field
                        name="newTerm"
                        label={additional ? 'New lease term (years)' : 'Remaining term (years)'}
                        placeholder="Required"
                      />
                    )}
                    {m !== 'reassessment_cpi' && (
                      <Field name="newIBR" label="Revised annual rate (%)" placeholder="Required" />
                    )}
                    {m === 'reassessment_term' && (
                      <Field
                        name="revisedOption"
                        label="Revised option price"
                        placeholder="Unchanged"
                        hint="Enter 0 to remove an option."
                      />
                    )}
                  </>
                )}
                <p className="hint col-span-full">
                  {additional
                    ? 'Use only for an additional asset at a commensurate stand-alone price.'
                    : m === 'reassessment_cpi'
                      ? 'The existing rate and remaining term are retained.'
                      : 'Revised cash flows take effect on the change date. A residual guarantee stays unchanged unless the lease ends.'}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
