import { CalendarClock } from 'lucide-react';
import { Field, Options, RateBasis, Toggle, useFormData } from './Fields';
import { indicators } from '@/lib/lessorInputs';
import { calendar, count, periodsPerYear } from '@/lib/schedule';
import type { Frequency } from '@/lib/types';
import { formatDisplayDate as display } from '@/lib/formatters';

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
        rows={2}
        maxLength={32000}
        placeholder={placeholder}
        value={data[name] || ''}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={problem || undefined}
        aria-describedby={name + '-help' + (problem ? ' ' + name + '-problem' : '')}
      />
      <small id={name + '-help'}>
        {hint ||
          'Enter one amount per period without thousands separators. Use 0 for a rent-free period or 5000 x 4 for four equal payments.'}
      </small>
    </div>
  );
}
function Dates({ change = false }: { change?: boolean }) {
  const { data: d } = useFormData();
  let p;
  try {
    const f = periodsPerYear(d.frequency as Frequency);
    const term = Number(d.term) / (d.termUnit === 'months' ? 12 : d.termUnit === 'periods' ? f : 1);
    p = calendar(d.commencementDate, count(term, f), f);
  } catch {
    return null;
  }
  if (change) {
    const at = p[Number(d.changePeriod) - 1];
    if (!at || at.period === 1) return null;
    return (
      <div className="lease-dates">
        <CalendarClock size={17} />
        Effective {display(at.start)} before any rent due that day
      </div>
    );
  }
  return (
    <div className="lease-dates">
      <CalendarClock size={17} />
      {p.length} {p.length === 1 ? 'period' : 'periods'} · First due{' '}
      {display(d.timing === 'advance' ? p[0].start : p[0].date)} · Original end {display(p.at(-1)!.date)}
    </div>
  );
}
function Changes() {
  const { data: d } = useFormData();
  const op = d.classification === 'operating',
    kind = d.lessorChange || 'none',
    add = kind === 'separate',
    convert = kind === 'convert';
  const nextOp = convert || (add && d.extraClass === 'operating');
  const types: Record<string, string> = op
    ? { none: 'No modification', operating: 'New operating lease from the change date' }
    : {
        none: 'No change',
        finance: 'Revised finance lease · asset continues',
        separate: 'Additional asset · separate lease',
        convert: 'Reclassify as operating from change date',
        residual: 'Lower unguaranteed residual estimate',
      };
  return (
    <Options
      title={op ? 'Operating lease modification' : 'Modification or residual review'}
      open={kind !== 'none'}
    >
      <Field name="lessorChange" label="Accounting treatment" options={types} wide />
      {kind !== 'none' && (
        <>
          <p className="hint col-span-full">
            {kind === 'finance'
              ? 'Use after confirming the modified terms would still be a finance lease at inception and IFRS 9 does not require derecognition. Existing terminal terms continue.'
              : add
                ? 'Use only for an additional asset priced consistently with its stand-alone price. The new asset is available on the change date.'
                : convert
                  ? 'Use when the modified terms would have been operating at inception. The asset re-enters the books at the preceding net investment.'
                  : op
                    ? 'The new agreement includes existing accrued or prepaid rent and unamortised direct costs. Review any change in lease classification separately.'
                    : 'Use an updated estimate below the original unguaranteed amount. The guaranteed floor stays unchanged.'}
          </p>
          <Field
            name="changePeriod"
            label="Effective period number"
            placeholder="e.g. 2"
            hint="Start of period 2 or later."
          />
          {kind === 'residual' ? (
            <Field name="revisedUrv" label="Revised unguaranteed residual" placeholder="Required" />
          ) : (
            <Field
              name="changeCount"
              label={add ? 'Additional lease periods' : 'New remaining periods'}
              placeholder="Required"
            />
          )}
          <Dates change />
          {kind !== 'residual' && (
            <>
              <Field
                name="changePayment"
                label={add ? 'Rent on additional asset' : 'New fixed receipt per period'}
                placeholder="Required"
                hint={
                  add ? 'Lease only, same timing and frequency.' : 'Same frequency, timing and service split.'
                }
              />
              {add && (
                <Field
                  name="extraClass"
                  label="Additional classification"
                  options={{ finance: 'Finance lease', operating: 'Operating lease' }}
                />
              )}
              {(add || convert) && (
                <Field
                  name="extraAssetClass"
                  label="Asset class"
                  type="text"
                  placeholder="Same as original"
                />
              )}
              {nextOp ? (
                <>
                  {add && <Field name="extraCost" label="Asset carrying amount" placeholder="Required" />}
                  <Field
                    name="extraLife"
                    label="Remaining life in years"
                    hint="Straight-line depreciation"
                    placeholder="Required"
                  />
                  <Field name="extraResidual" label="Residual value" />
                </>
              ) : (
                add && (
                  <>
                    <Field
                      name="extraRate"
                      label="Annual implicit rate (%)"
                      placeholder="Required"
                      hint="Financier, original annual rate basis."
                    />
                    <Field name="extraGrv" label="Guaranteed residual" />
                    <Field name="extraUrv" label="Unguaranteed residual" />
                  </>
                )
              )}
              {(op || nextOp) && <Field name="newIncentive" label="New lease incentive" />}
              {(op || convert || add) && <Field name="changeCosts" label="New direct costs" />}
            </>
          )}
        </>
      )}
    </Options>
  );
}

export default function LessorCalculator() {
  const { data: d, set } = useFormData();
  const op = d.classification === 'operating',
    dealer = d.lessorType === 'dealer',
    solve = d.rateMode === 'solve',
    custom = d.useCustomSchedule === 'true',
    land = d.depreciationMethod === 'Land',
    fair = d.depreciationMethod === 'Fair value',
    reducing = d.depreciationMethod === 'Reducing Balance',
    transfer = d.endAction === 'transfer' || d.endAction === 'purchase';
  return (
    <>
      <div className="fields">
        <Field
          name="classification"
          label="Lease classification"
          options={{ finance: 'Finance lease', operating: 'Operating lease' }}
        />
        {op ? (
          <Field name="assetClass" label="Asset class" type="text" placeholder="e.g. Office equipment" />
        ) : (
          <Field
            name="lessorType"
            label="Lessor type"
            options={{ financier: 'Financier', dealer: 'Manufacturer or dealer' }}
          />
        )}
        <Field name="commencementDate" label="Commencement date" type="date" />
        <div className="term-field">
          <Field name="term" label="Lease term" placeholder="e.g. 5" />
          <select
            aria-label="Lease term unit"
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
          <span id="receipt-label">Rent due</span>
          <div className="segment" role="group" aria-labelledby="receipt-label">
            {['advance', 'arrears'].map((t) => (
              <button type="button" key={t} aria-pressed={d.timing === t} onClick={() => set('timing', t)}>
                {t === 'advance' ? 'Advance' : 'Arrears'}
              </button>
            ))}
          </div>
        </div>
        <Dates />
        <div className="col-span-full">
          <Toggle name="useCustomSchedule">Enter stepped payments or rent-free periods</Toggle>
        </div>
        {custom ? (
          <Series
            name="customPayments"
            label="Contractual payments in order"
            placeholder="0, 10000 x 2, 12000 x 2"
          />
        ) : (
          <>
            <Field name="paymentAmount" label="Fixed receipt per period" placeholder="e.g. 25,000" />
            <Field name="rentEscalation" label="Fixed annual increase (%)" />
          </>
        )}
        <p className="hint col-span-full">
          Include in-substance fixed rent and payments at the commencement index. Enter contingent amounts
          separately below.
        </p>
        {op ? (
          <>
            <Field name="assetCost" label="Asset carrying amount" placeholder="Required" />
            <Field
              name="depreciationMethod"
              label="Asset measurement"
              options={{
                'Straight-Line': 'Straight-line',
                'Reducing Balance': 'Reducing balance',
                Land: 'Indefinite-life land',
                'Fair value': 'IAS 40 · Fair value',
              }}
            />
            {!land && !fair && (
              <>
                <Field
                  name="usefulLife"
                  label={reducing ? 'Annual depreciation (%)' : 'Remaining useful life (years)'}
                  placeholder="Required"
                />
                <Field name="residualValue" label="Asset residual value" />
              </>
            )}
            <Field name="operatingIdc" label="Initial direct costs" />
            <Field name="leaseIncentives" label="Incentive paid at start" />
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
                <Field name="dealerCost" label="Inventory carrying amount" placeholder="Required" />
                <Field name="marketRate" label="Annual market rate (%)" placeholder="Required" />
              </>
            ) : (
              !solve && <Field name="implicitRate" label="Annual implicit rate (%)" placeholder="Required" />
            )}
            {(dealer || !solve) && <RateBasis />}
            <Field
              name="fairValue"
              label={dealer || solve ? 'Asset fair value' : 'Fair value check'}
              placeholder={dealer || solve ? 'Required' : 'Optional'}
            />
          </>
        )}
      </div>
      {!op ? (
        <Options
          title="Residual values, options & costs"
          open={!!(d.grv || d.urv || d.idc || d.leaseIncentives || transfer || d.endPenalty)}
        >
          <Field
            name="endAction"
            label="At the end of the assessed term"
            wide
            options={{
              return: 'Asset returned to lessor',
              purchase: 'Purchase option reasonably certain',
              transfer: 'Ownership transfers without further payment',
              penalty: 'Early termination reflected in the term',
            }}
          />
          {d.endAction === 'purchase' && (
            <Field name="exercise" label="Purchase price" placeholder="Required" />
          )}
          {!transfer && (
            <>
              <Field
                name="grv"
                label="Guaranteed residual"
                hint="Full qualifying floor guaranteed by the lessee, a related party or an eligible third party."
              />
              <Field
                name="urv"
                label="Unguaranteed residual"
                hint="Only the estimated value above that floor."
              />
              <Field
                name="returnedValue"
                label="Asset value on return"
                placeholder="Use final estimate"
                hint="Optional settlement value. Cash covers only the guaranteed shortfall."
              />
              {d.endAction === 'penalty' && (
                <Field name="endPenalty" label="Termination penalty" placeholder="Required" />
              )}
            </>
          )}
          <Field
            name="idc"
            label={dealer ? 'Selling costs at commencement' : 'Eligible initial direct costs'}
          />
          <Field name="leaseIncentives" label="Incentive paid at start" />
          {!dealer && (
            <Field name="carrying" label="Asset carrying amount" placeholder="Use implied fair value" />
          )}
        </Options>
      ) : (
        <Options
          title={fair ? 'Income pattern & fair values' : 'Income pattern & impairment'}
          open={fair || !!d.recoverable || d.pattern === 'weights'}
        >
          <Field
            wide
            name="pattern"
            label="Rent and direct cost allocation"
            options={{ straight: 'Straight-line', weights: 'Other systematic benefit pattern' }}
          />
          {d.pattern === 'weights' && (
            <Series
              name="benefitWeights"
              label="Relative benefit consumed each period"
              placeholder="5, 3, 2"
              hint="Use only if this better represents consumption of benefits. Document the rationale below."
            />
          )}
          {fair ? (
            <Series
              name="propertyValues"
              label="IAS 40 property fair values"
              placeholder="1=520000, 2=535000"
              hint="Enter period number and fair value excluding separately recognised rent balances. Supply a valuation at each reporting date, which must coincide with a period end."
            />
          ) : (
            <Series
              name="recoverable"
              label="IAS 36 recoverable amounts"
              placeholder="1=43000, 3=52000"
              hint="Optional period-end assessments for the whole cost-model asset including direct costs. Include a higher value only for a supported reversal."
            />
          )}
        </Options>
      )}
      <Options
        title="Services & variable rent"
        open={d.allocation === 'split' || !!d.variableRent || !!d.indexRent}
      >
        <Field
          wide
          name="allocation"
          label="Fixed invoice includes"
          options={{ lease: 'Lease component only', split: 'Lease and a distinct service' }}
        />
        {d.allocation === 'split' && (
          <>
            <Field name="leasePrice" label="Stand-alone lease price" placeholder="Required" />
            <Field name="servicePrice" label="Stand-alone service price" placeholder="Required" />
            <p className="hint col-span-full">
              Use comparable prices. The service is earned evenly within each invoice period. Incentives and
              variable amounts relate only to the lease.
            </p>
          </>
        )}
        <Series
          name="variableRent"
          label="Usage or sales rent per period"
          placeholder="400, 500, 600"
          hint="Actual amounts earned and collected at period end. Enter zeros for periods with no amount."
        />
        <Series
          name="indexRent"
          label="Differences from initial indexed rent"
          placeholder="0, 160, -80"
          hint="Enter actual increases or decreases in currency at period end. Exclude forecast inflation. Use one amount per period after changes."
        />
      </Options>
      <Changes />
      {!op && d.lessorChange !== 'convert' && (
        <Options title="Expected credit losses" open={!!d.creditTargets}>
          <Series
            name="creditTargets"
            label="IFRS 9 closing loss allowance"
            placeholder="0=1250, 1=950, 2=300"
            hint="Supply assessed allowance balances. Period 0 is commencement. Later numbers are period ends. Balances carry forward until changed or fully settled. Review credit-impaired leases separately."
          />
        </Options>
      )}
      <Options title="Classification & reporting" open={!!d.reportFrom}>
        <Field
          name="reportFrom"
          label="Reporting period start"
          type="date"
          hint="Defaults to the preceding 12 months."
        />
        <Field
          name="inception"
          label="Inception date"
          type="date"
          hint="Classification is assessed at inception."
        />
        {!op && <Field name="assetClass" label="Asset class" type="text" placeholder="e.g. Machinery" />}
        <Field name="economicLife" label="Economic life (years)" placeholder="Optional" />
        <p className="hint col-span-full">
          Assess the transfer of substantially all risks and rewards. Indicators inform your judgement. No
          fixed percentage determines classification. Assess land and buildings separately where required.
        </p>
        {Object.entries(indicators).map(([key, text]) => (
          <Toggle name={key} key={key}>
            {text}
          </Toggle>
        ))}
        <Series
          name="rationale"
          label="Reason for the classification"
          placeholder="Describe who bears the principal risks and rewards."
          hint="Record significant judgements for the Basis table."
        />
        <Series
          name="riskNote"
          label="Leasing activity and retained risk"
          placeholder="Describe residual exposure, guarantees and safeguards."
          hint="Included in the reporting extract under IFRS 16.92."
        />
      </Options>
    </>
  );
}
