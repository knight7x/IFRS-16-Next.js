import { CalendarClock } from 'lucide-react';
import { Field, Options, RateBasis, Toggle, useFormData } from './Fields';
import { calendar, count, periodsPerYear } from '@/lib/schedule';
import { formatDisplayDate as show } from '@/lib/formatters';
import type { Frequency } from '@/lib/types';

function Series({
  name,
  label,
  placeholder,
  hint,
}: {
  name: string;
  label: string;
  placeholder: string;
  hint?: string;
}) {
  const { data, set, invalid, message } = useFormData();
  const problem = invalid === name;
  return (
    <div className="field col-span-full">
      <label htmlFor={name}>{label}</label>
      {problem && (
        <small id={name + '-problem'} className="field-problem">
          {message}
        </small>
      )}
      <textarea
        id={name}
        value={data[name] || ''}
        placeholder={placeholder}
        maxLength={32000}
        rows={2}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={problem || undefined}
        aria-describedby={name + '-hint' + (problem ? ' ' + name + '-problem' : '')}
      />
      <small id={name + '-hint'}>
        {hint ||
          'Enter one amount per period without thousands separators. Use 0 for a holiday or 10000 x 3 for three instalments.'}
      </small>
    </div>
  );
}

function Dates({ change = false }: { change?: boolean }) {
  const { data: d } = useFormData();
  let dates;
  try {
    const f = periodsPerYear(d.frequency as Frequency);
    const years = Number(d.term) / (d.termUnit === 'months' ? 12 : d.termUnit === 'periods' ? f : 1);
    dates = calendar(d.transDate, count(years, f), f);
  } catch {
    return null;
  }
  const at = dates[Number(d.changePeriod) - 1];
  if (change && (!at || at.period === 1)) return null;
  return (
    <div className="lease-dates">
      <CalendarClock size={17} />
      {change
        ? 'Change effective ' + show(at.start) + ' before any rent due that day'
        : dates.length +
          (dates.length === 1 ? ' period' : ' periods') +
          ' · First due ' +
          show(d.timing === 'advance' ? dates[0].start : dates[0].date) +
          ' · Original end ' +
          show(dates.at(-1)!.date)}
    </div>
  );
}

export default function SaleAndLeaseback() {
  const { data: d, set } = useFormData();
  const sale = d.saleStatus === 'sale',
    failed = d.saleStatus === 'financing',
    byRent = d.pricingBasis === 'rent',
    variable = d.variableSale === 'true',
    buyer = d.buyerMode !== 'none',
    changed = d.saleChange !== 'none';
  return (
    <>
      <div className="fields">
        <Field
          name="saleStatus"
          label="Does control transfer under IFRS 15?"
          wide
          options={{
            '': 'Select your assessment',
            sale: 'Yes · sale and leaseback',
            financing: 'No · financing only',
          }}
        />
        <p className="hint col-span-full">
          Consider who can direct use of the asset and obtain its remaining benefits. Review repurchase terms
          before you decide.
        </p>
        {d.saleStatus && (
          <>
            <Field name="nbv" label="Asset carrying amount" placeholder="Required" />
            <Field name="salePrice" label="Cash proceeds" placeholder="Required" />
            <Field name="transDate" label="Transfer date" type="date" />
            <div className="term-field">
              <Field name="term" label={failed ? 'Financing term' : 'Leaseback term'} placeholder="e.g. 5" />
              <select
                aria-label="Term unit"
                value={d.termUnit}
                onChange={(e) => set('termUnit', e.target.value)}
              >
                <option value="years">Years</option>
                <option value="months">Months</option>
                <option value="periods">Periods</option>
              </select>
            </div>
            <Field
              name="frequency"
              label="Frequency"
              options={{
                Monthly: 'Monthly',
                Quarterly: 'Quarterly',
                'Semi-annually': 'Semi-annually',
                Annually: 'Annually',
              }}
            />
            <div className="field">
              <span id="sale-due">Payment timing</span>
              <div className="segment" role="group" aria-labelledby="sale-due">
                {['advance', 'arrears'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={t === d.timing}
                    onClick={() => set('timing', t)}
                  >
                    {t === 'advance' ? 'Advance' : 'Arrears'}
                  </button>
                ))}
              </div>
            </div>
            <Dates />
            <Field
              name="paymentPlan"
              label="Payment plan"
              options={{ level: 'Equal instalments', series: 'Stepped or rent-free' }}
            />
            {d.paymentPlan === 'level' ? (
              <Field
                name="payment"
                label={failed ? 'Repayment per period' : 'Fixed payment per period'}
                placeholder="Required"
              />
            ) : (
              <Series
                name="salePayments"
                label={failed ? 'Repayments in order' : 'Fixed payments in order'}
                placeholder="0, 10000, 12500 x 2"
              />
            )}
            {sale ? (
              <>
                <Field
                  name="pricingBasis"
                  label="More readily determinable difference"
                  wide
                  options={{
                    asset: 'Sale proceeds vs asset fair value',
                    rent: 'PV of contract rent vs market rent',
                  }}
                />
                {!byRent ? (
                  <Field name="fairValue" label="Asset fair value" placeholder="Required" />
                ) : (
                  <>
                    <Field
                      name="rentInput"
                      label="Market rent comparison"
                      options={{ pv: 'Enter the present value', series: 'Discount a market schedule' }}
                    />
                    {d.rentInput === 'series' ? (
                      <Series
                        name="marketPayments"
                        label="Comparable market payments"
                        placeholder="7500 x 3"
                        hint="Use amounts on the same dates and with the same payment timing."
                      />
                    ) : (
                      <Field name="marketPV" label="Present value of market rent" placeholder="Required" />
                    )}
                    <p className="hint col-span-full">
                      This benchmark uses the difference in rent values to infer adjusted sale proceeds.
                      Include comparable variable amounts where applicable.
                    </p>
                  </>
                )}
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
                {!byRent &&
                  Number(d.salePrice?.replaceAll(',', '')) > Number(d.fairValue?.replaceAll(',', '')) && (
                    <>
                      <div className="col-span-full">
                        <Toggle name="independentRate">
                          Use a different rate for the additional financing
                        </Toggle>
                      </div>
                      {d.independentRate === 'true' && (
                        <Field
                          name="loanRate"
                          label="Annual financing rate (%)"
                          placeholder="Required"
                          hint="Use the same annual rate convention."
                        />
                      )}
                    </>
                  )}
              </>
            ) : (
              <>
                <Field
                  name="balloon"
                  label="Final balloon payment"
                  hint="Paid at expiry in addition to regular instalments."
                />
                <p className="hint col-span-full">
                  The seller keeps the asset. Both parties record financing at the effective rate implied by
                  the repayments. No new right of use arises.
                </p>
                <Field
                  name="assetLife"
                  label="Remaining asset life (years)"
                  placeholder="Optional"
                  hint="Enter to continue straight-line depreciation."
                />
                {d.assetLife && <Field name="assetResidual" label="Asset residual value" />}
              </>
            )}
          </>
        )}
      </div>
      {sale && (
        <>
          <Options title="Variable rent · IFRS 16.102A" open={variable}>
            <div className="col-span-full">
              <Toggle name="variableSale">Payments depend on turnover or usage</Toggle>
            </div>
            {variable && (
              <>
                {d.timing === 'advance' && (
                  <p className="notice col-span-full" role="alert">
                    Variable rent requires payments in arrears. Select Arrears above only if it matches the
                    contract. Advance payments with variable rent need a separate valuation.
                  </p>
                )}
                <p className="hint col-span-full">
                  Enter only the variable part here. Enter 0 in the fixed payment field if all rent is
                  variable. Treat index or rate changes separately.
                </p>
                <Field
                  name="variableMethod"
                  label="Subsequent measurement"
                  options={{ expected: 'Expected payments', equal: 'Equal periodic payments' }}
                />
                <Field
                  name="retainedPercent"
                  label="Assessed right retained (%)"
                  placeholder="Derive from expected rent"
                  hint="Optional independent valuation."
                />
                <Series
                  name="expectedPayments"
                  label="Expected variable amounts at transfer"
                  placeholder="10902, 13124, 14243, 15101, 13121"
                />
                <Series
                  name="actualPayments"
                  label="Actual variable amounts paid"
                  placeholder="10902, 14321"
                  hint="Start with period one. Unentered future amounts use the original forecast. Enter 0 for an actual zero."
                />
              </>
            )}
          </Options>
          <Options title="Buyer-lessor accounting" open={buyer}>
            <Field
              name="buyerMode"
              label="Buyer classification"
              wide
              options={{
                none: 'Seller-lessee only',
                operating: 'Buyer · operating lease',
                finance: 'Buyer · finance lease',
              }}
            />
            {buyer && (
              <>
                {d.buyerMode === 'operating' && (
                  <Field
                    name="buyerLife"
                    label="Buyer useful life (years)"
                    placeholder="Required"
                    hint="Straight-line depreciation from purchase."
                  />
                )}
                <Field
                  name="buyerResidual"
                  label={
                    d.buyerMode === 'finance' ? 'Unguaranteed return value' : 'Residual value at end of life'
                  }
                />
                <p className="hint col-span-full">
                  The buyer assesses classification independently. Assumes a financier or asset owner with no
                  additional costs and full collection. Assess credit impairment separately.
                </p>
              </>
            )}
          </Options>
          <Options title="Leaseback changes & surrender" open={changed}>
            <Field
              name="saleChange"
              label="Change after the sale"
              wide
              options={{
                none: 'No change',
                index: 'Index reset under original contract',
                rent: 'Change in consideration',
                partial: 'Partial surrender',
                full: 'Full termination',
              }}
            />
            {changed && (
              <>
                <p className="hint col-span-full">
                  Use fixed payments and seller-only reporting for one change at a period boundary. Any
                  separate loan continues on its original terms.
                </p>
                <Field name="changePeriod" label="Effective period number" placeholder="e.g. 3" />
                {d.saleChange === 'partial' && (
                  <Field name="scopePct" label="Physical share surrendered (%)" placeholder="Required" />
                )}
                <Dates change />
                {d.saleChange !== 'full' && (
                  <>
                    <Field
                      name="revisedRent"
                      label="New rent per remaining period"
                      placeholder="Required"
                      hint="Exclude separate financing. Original expiry is unchanged."
                    />
                    {d.saleChange !== 'index' && (
                      <Field name="newIBR" label="Revised annual rate (%)" placeholder="Required" />
                    )}
                  </>
                )}
                {['partial', 'full'].includes(d.saleChange) && (
                  <Field name="changeFee" label="Termination fee at change" />
                )}
              </>
            )}
          </Options>
        </>
      )}
      <Options title="Control assessment & reporting" open={!!d.reportFrom || d.controlTerms !== 'ordinary'}>
        <Field
          name="controlTerms"
          label="Repurchase terms"
          wide
          options={{
            ordinary: 'No substantive repurchase feature',
            repurchase: 'Substantive seller call or forward',
            put: 'Buyer put option',
          }}
        />
        {d.controlTerms === 'repurchase' && (
          <p className="notice col-span-full">
            A substantive right or obligation to repurchase prevents control passing to the buyer. Choose
            financing only.
          </p>
        )}
        {d.controlTerms === 'put' && (
          <p className="hint col-span-full">
            Consider the repurchase price relative to the original price, expected market value, timing and
            the buyer’s incentive to exercise under IFRS 15.B70–B76.
          </p>
        )}
        <Field name="assetClass" label="Asset class" type="text" placeholder="e.g. Building" />
        <Field
          name="reportFrom"
          label="Reporting period start"
          type="date"
          hint="Defaults to the preceding 12 months."
        />
        <Series
          name="saleNote"
          label="Assessment and assumptions"
          placeholder="Explain who controls the asset and why."
          hint="Included in the Basis table."
        />
      </Options>
    </>
  );
}
