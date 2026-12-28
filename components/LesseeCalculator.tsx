import { Field, Options, RateBasis, Toggle, useFormData } from './Fields';
import { assessedTerm, changes, eventKey, keepsRate, keepsTerm, losesSpace } from '@/lib/lesseeInputs';
import { Plus, Trash2, CalendarClock } from 'lucide-react';
import { calendar, periodsPerYear } from '@/lib/schedule';
import { formatDisplayDate } from '@/lib/formatters';
import type { Frequency } from '@/lib/types';

function Amounts({
  name,
  label,
  hint,
  placeholder,
}: {
  name: string;
  label: string;
  hint?: string;
  placeholder?: string;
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
        name={name}
        rows={2}
        maxLength={32000}
        value={data[name] || ''}
        placeholder={placeholder || '0, 5000 x 4, 5500 x 7'}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={problem || undefined}
        aria-describedby={name + '-help' + (problem ? ' ' + name + '-problem' : '')}
      />
      <small id={name + '-help'}>
        {hint ||
          'Enter one amount per period without thousands separators. Use 0 for a rent-free period and 5000 x 4 for four equal amounts.'}
      </small>
    </div>
  );
}

function PaymentDates() {
  const { data: d } = useFormData();
  let periods;
  try {
    const f = periodsPerYear(d.frequency as Frequency);
    const n = assessedTerm(d, (k) => Number(d[k]?.replaceAll(',', '') || 0), f).years * f;
    if (n < 1 || n > 1200 || Math.abs(n - Math.round(n)) > 0.000001) return null;
    periods = calendar(d.commencementDate, Math.round(n), f);
  } catch {
    return null;
  }

  return (
    <div className="lease-dates">
      <CalendarClock size={17} />
      {periods.length} {periods.length === 1 ? 'period' : 'periods'} · First due date{' '}
      {formatDisplayDate(d.timing === 'advance' ? periods[0].start : periods[0].date)} · Original end{' '}
      {formatDisplayDate(periods.at(-1)!.date)}
    </div>
  );
}

function ChangeForm({ i, total }: { i: number; total: number }) {
  const { data: d, set } = useFormData();
  const key = (name: string) => eventKey(i, name);
  const type = d[key('modType')] || 'standard';
  const full = losesSpace(type) && Number(d[key('scopePct')]) === 100;
  const cpi = type === 'reassessment_cpi',
    guarantee = type === 'reassessment_grv';
  const mode = d[key('paymentMode')] || 'level';
  const separate = type === 'scope_increase_separate';
  const canChangeEnd = !full && !keepsTerm(type) && !separate;
  return (
    <fieldset className="change-card">
      <legend>Change {i + 1}</legend>
      <div className="fields">
        <Field wide name={key('modType')} label="Type of change" options={changes} />
        <Field
          name={key('modDate')}
          type="date"
          label="Effective date"
          hint="First day of a later payment period, before rent is paid."
        />
        {separate && (
          <>
            <Field
              name={key('availableDate')}
              label="Asset available for use"
              type="date"
              hint="Recognition starts when available. Defaults to the effective date."
            />
            <Field
              name={key('separateFrequency')}
              label="Additional lease frequency"
              options={{
                '': 'Same frequency',
                Monthly: 'Monthly',
                Quarterly: 'Quarterly',
                'Semi-annually': 'Semi-annually',
                Annually: 'Annually',
              }}
            />
            <Field
              name={key('separateTiming')}
              label="Additional payment timing"
              options={{ '': 'Same timing', advance: 'Advance', arrears: 'Arrears' }}
            />
          </>
        )}
        {losesSpace(type) && (
          <Field
            name={key('scopePct')}
            label="Physical rights given up (%)"
            hint="Exclude time lost. Use 0 for no space surrendered or 100 for full termination."
          />
        )}
        {(losesSpace(type) || type === 'shorten') && (
          <Field
            name={key('penalty')}
            label="Penalty paid immediately"
            hint="Exclude any penalty already paid or included in revised future payments."
          />
        )}
        {!full && !keepsTerm(type) && (
          <>
            <Field
              name={key('newTerm')}
              label={separate ? 'Additional term' : 'Remaining term'}
              placeholder="Required"
              hint={
                separate
                  ? 'From the date the asset becomes available.'
                  : 'From this change date. Time lost is calculated automatically.'
              }
            />
            <Field
              name={key('newTermUnit')}
              label="Term unit"
              options={{ years: 'Years', months: 'Months', periods: 'Periods' }}
            />
          </>
        )}
        {!full && !keepsRate(type) && (
          <Field
            name={key('newIBR')}
            label="Revised discount rate (% p.a.)"
            placeholder="Required"
            hint="Use the revised implicit rate if readily determinable, otherwise the revised IBR."
          />
        )}
        {!full && !guarantee && (
          <>
            <Field
              name={key('paymentMode')}
              label="Revised rent pattern"
              options={
                cpi
                  ? { level: 'Equal payments', custom: 'Payment list', index: 'Index ratio' }
                  : { level: 'Equal payments', custom: 'Payment list' }
              }
            />
            {mode === 'index' && cpi ? (
              <>
                <Field name={key('oldIndex')} label="Previous index" />
                <Field name={key('newIndex')} label="New index" />
              </>
            ) : mode === 'custom' ? (
              <Amounts name={key('newPayments')} label="Revised amounts from this date" />
            ) : (
              <Field
                name={key('newPayment')}
                label={separate ? 'Additional lease rent' : 'Revised rent per period'}
                placeholder="Required"
              />
            )}
          </>
        )}
        {guarantee && (
          <Field
            name={key('revisedGuarantee')}
            label="New expected guarantee payment"
            placeholder="Required"
          />
        )}
        {canChangeEnd && (
          <>
            <Field
              name={key('revisedOption')}
              label="New purchase price"
              placeholder="Unchanged"
              hint="Use 0 if exercise is no longer reasonably certain."
            />
            <Field name={key('revisedGuarantee')} label="New expected guarantee" placeholder="Unchanged" />
            <Field name={key('revisedPenalty')} label="New penalty at expiry" placeholder="Unchanged" />
            <Field name={key('revisedLife')} label="Remaining useful life (years)" placeholder="Unchanged" />
            {d.allocation === 'split' && (
              <>
                <Field
                  name={key('newLeasePrice')}
                  label="New lease stand-alone price"
                  placeholder="Unchanged"
                />
                <Field
                  name={key('newServicePrice')}
                  label="New services stand-alone price"
                  placeholder="Unchanged"
                />
              </>
            )}
          </>
        )}
      </div>
      <p className="hint mt-3">
        {full
          ? 'The remaining liability and right of use are removed at this date.'
          : separate
            ? 'Use only for a distinct additional right priced commensurately with its stand-alone price. Enter lease-only amounts.'
            : guarantee
              ? 'Only the expected guarantee changes. The existing rate and rent stream continue.'
              : cpi
                ? 'Remeasure when payments change, using the existing rate. Index ratio scales the entire remaining gross rent.'
                : type === 'reassessment_fixed'
                  ? 'Enter the revised in-substance fixed rents for the original remaining term at the existing rate.'
                  : type === 'reassessment_floating'
                    ? 'Use the revised rate to reflect the floating interest reset.'
                    : 'Supply all remaining contractual amounts after future incentives. Enter combined rent for a split contract.'}
      </p>
      {total > 1 && (
        <button type="button" className="plain-button mt-2" onClick={() => set('removeEvent', String(i))}>
          <Trash2 size={15} />
          Remove change {i + 1}
        </button>
      )}
    </fieldset>
  );
}

export default function LesseeCalculator() {
  const { data: d, set } = useFormData();
  const exempt = d.exemptionType !== 'none';
  const total = Math.max(1, Math.min(60, Math.floor(Number(d.eventCount) || 1)));
  const split = d.allocation === 'split';
  const variable = d.variableOn === 'true';
  const fair = d.assetModel === 'fair';
  const solve = d.discountSource === 'solve';
  const decisions = { '': 'Select an assessment', yes: 'Yes', no: 'No or unresolved' };
  return (
    <>
      <div className="fields">
        <Field name="commencementDate" label="Commencement date" type="date" />
        <div className="term-field">
          <Field
            name="leaseTerm"
            label={d.termOptions === 'true' ? 'Non-cancellable term' : 'Lease term'}
            placeholder="e.g. 3"
          />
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
          label="Payment frequency"
          options={{
            Monthly: 'Monthly',
            Quarterly: 'Quarterly',
            'Semi-annually': 'Semi-annually',
            Annually: 'Annually',
          }}
        />
        <div className="field">
          <span id="timing-label">Payment timing</span>
          <div className="segment" role="group" aria-labelledby="timing-label">
            {['advance', 'arrears'].map((t) => (
              <button key={t} type="button" onClick={() => set('timing', t)} aria-pressed={d.timing === t}>
                {t === 'advance' ? 'Advance' : 'Arrears'}
              </button>
            ))}
          </div>
        </div>
        <Field
          name="paymentPlan"
          label="Rent pattern"
          options={{ level: 'Equal payments', increase: 'Fixed annual increases', custom: 'Custom schedule' }}
        />
        {d.paymentPlan !== 'custom' && (
          <Field
            name="leasePayment"
            label={split ? 'Contract payment per period' : 'Payment per period'}
            placeholder="e.g. 10,000"
          />
        )}
        {d.paymentPlan === 'increase' && (
          <>
            <Field
              name="annualStep"
              label="Fixed annual increase (%)"
              hint="From each anniversary of commencement. Do not project future CPI."
            />
            <Field name="freePeriods" label="Initial rent-free periods" />
          </>
        )}
        {d.paymentPlan === 'custom' && (
          <Amounts name="leasePayments" label={split ? 'Contract amounts by period' : 'Rent by period'} />
        )}
        <PaymentDates />
        {!exempt && (
          <>
            <Field
              name="discountSource"
              label="Rate source"
              options={{
                ibr: 'Incremental borrowing rate',
                implicit: 'Known implicit rate',
                solve: 'Calculate implicit rate',
              }}
            />
            {!solve && <Field name="ibr" label="Discount rate (% p.a.)" placeholder="e.g. 8.5" />}
            <RateBasis />
            {solve && (
              <>
                <p className="hint col-span-full">
                  Use only when all lessor inputs are available. Enter 0 for known nil amounts. Exclude
                  services and enter any expected payment by the lessee separately under End payments.
                </p>
                <Field
                  name="underlyingFairValue"
                  label="Fair value of underlying asset"
                  placeholder="Required"
                />
                <Field
                  name="lessorDirectCosts"
                  label="Lessor’s qualifying direct costs"
                  placeholder="Required"
                />
                <Field
                  name="totalGuaranteed"
                  label="Total guaranteed residual"
                  placeholder="Required"
                  hint="Include qualifying guarantees from all parties."
                />
                <Field
                  name="unguaranteed"
                  label="Unguaranteed residual"
                  placeholder="Required"
                  hint="The remaining residual value accruing to the lessor."
                />
              </>
            )}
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
      <p className="hint mt-4">
        {!exempt
          ? 'Use the implicit rate when readily determinable. Otherwise use the incremental borrowing rate. Include fixed and in-substance fixed amounts and index-linked rent at the current index.'
          : d.exemptionType === 'shortterm'
            ? 'Apply by asset class for a lease of at most 12 months with no purchase option. A term change or modification requires a new assessment.'
            : 'Assess value when new on a lease-by-lease basis. Confirm independent use and no actual or expected sublease.'}
      </p>
      <Options
        title="Lease assessment & component allocation"
        open={
          d.allocation !== 'lease' ||
          d.termOptions === 'true' ||
          d.checkScope === 'true' ||
          exempt ||
          !!(d.contractNote || d.assetClass || d.reportFrom)
        }
      >
        <p className="hint col-span-full">
          Check scope and control of an identified asset. Enter the enforceable term including extensions
          reasonably certain to be exercised and periods when termination is reasonably certain to be avoided.
        </p>
        <div className="col-span-full">
          <Toggle name="checkScope">Check the lease definition before calculating</Toggle>
        </div>
        {d.checkScope === 'true' && (
          <>
            <Field
              name="inScope"
              label="Within IFRS 16 scope?"
              options={decisions}
              hint="Review scope exclusions in paragraphs 3 and 4."
            />
            <Field
              name="identified"
              label="Identified asset?"
              options={decisions}
              hint="Consider any substantive substitution right throughout the period of use."
            />
            <Field name="benefits" label="Substantially all benefits from use?" options={decisions} />
            <Field
              name="directs"
              label="Customer directs use?"
              options={decisions}
              hint="Include the operating and design tests where decisions are predetermined."
            />
          </>
        )}
        <div className="col-span-full">
          <Toggle name="termOptions">Build the term from non-cancellable and optional periods</Toggle>
        </div>
        {d.termOptions === 'true' && (
          <>
            <p className="col-span-full hint">
              Enter the non-cancellable term above. Enter each additional period only once, in the same unit.
              Check economic incentives and enforceability.
            </p>
            <Field name="afterBreak" label={'Period after break (' + d.termUnit + ')'} />
            <Toggle name="avoidBreak">Reasonably certain to avoid termination</Toggle>
            <Field name="extensionTerm" label={'Optional extension (' + d.termUnit + ')'} />
            <Toggle name="exerciseExtension">Reasonably certain to extend</Toggle>
          </>
        )}
        <Field
          name="assetClass"
          label="Underlying asset class"
          type="text"
          placeholder="e.g. Office property"
        />
        <Field
          name="reportFrom"
          label="Reporting period start"
          type="date"
          hint="Optional. The default is a year ending on your reporting date."
        />
        <Field
          name="contractNote"
          label="Assessment and judgements"
          type="text"
          placeholder="Options, restrictions and material exposures"
          wide
        />
        <Field
          wide
          name="allocation"
          label="Contract components"
          options={{
            lease: 'Lease component only',
            split: 'Allocate rent and services by relative stand-alone prices',
            combine: 'Combine related services under the class election',
          }}
        />
        {split && (
          <>
            <Field name="leasePrice" label="Lease stand-alone price" />
            <Field name="servicePrice" label="Services stand-alone price" />
            <p className="hint col-span-full">
              Enter combined periodic payments above. Other costs and incentives are lease-only. Services are
              consumed over each payment period.
            </p>
          </>
        )}
        {d.exemptionType === 'lowvalue' && (
          <div className="col-span-full">
            <Toggle name="ineligibleLow">
              Asset is sublet, expected to be sublet, highly dependent on other assets or above low value when
              new
            </Toggle>
          </div>
        )}
        {d.exemptionType === 'shortterm' && (
          <Toggle name="hasOption">The contract contains a purchase option</Toggle>
        )}
      </Options>
      <Options
        title="Prepayments, incentives & initial costs"
        open={
          !!(
            d.extraPrepaid ||
            d.lesseeIncentives ||
            d.lesseeIdc ||
            d.lesseeDismantling ||
            d.creditsOn === 'true'
          )
        }
      >
        <Field
          name="extraPrepaid"
          label="Additional prepaid rent"
          hint="Exclude the first scheduled advance and future instalments."
        />
        <Field name="prepaymentDate" label="Date paid" type="date" hint="Defaults to commencement." />
        <Field
          name="lesseeIncentives"
          label="Other incentives received"
          hint="At commencement, excluding credits entered below."
        />
        {!exempt && (
          <Field
            name="lesseeIdc"
            label="Initial direct costs"
            hint="Incremental costs incurred only because the lease was obtained."
          />
        )}
        <div className="col-span-full">
          <Toggle name="creditsOn">Incentives offset against scheduled rent</Toggle>
        </div>
        {d.creditsOn === 'true' && (
          <Amounts
            name="creditSeries"
            label="Rent credits per period"
            hint="Enter one credit per original period, including 0 where none is due. Each credit reduces the lease component."
          />
        )}
        {!exempt && (
          <>
            <Field
              name="lesseeDismantling"
              label="Restoration provision (PV)"
              hint="Obligation at commencement, measured separately under IAS 37."
            />
            <Toggle name="trackProvision">Track provision unwinding</Toggle>
            {d.trackProvision === 'true' && (
              <>
                <Field name="provisionRate" label="Annual effective provision rate (%)" />
                <Field
                  name="restoreCash"
                  label="Settlement at expiry"
                  placeholder="Leave open"
                  hint="Enter only when the obligation will be settled in full."
                />
              </>
            )}
          </>
        )}
      </Options>
      {!exempt && (
        <Options
          title="End payments, ownership & asset measurement"
          open={
            !!(
              d.grv ||
              d.purchaseOption ||
              d.endPenalty ||
              d.usefulLife ||
              d.ownershipTransfer === 'true' ||
              d.assetModel !== 'cost' ||
              d.valueOn === 'true'
            )
          }
        >
          <Field
            name="grv"
            label="Expected guarantee payment"
            hint="Amount expected under the residual value guarantee."
          />
          <Field
            name="endPenalty"
            label="Contractual exit penalty"
            hint="Include where the assessed term assumes termination at expiry."
          />
          <Field
            name="purchaseOption"
            label="Purchase option price"
            hint="Include only where exercise is reasonably certain."
          />
          <Field
            name="usefulLife"
            label="Useful life (years)"
            hint="Required for purchase or ownership transfer. Otherwise the shorter life applies."
          />
          <div className="col-span-full">
            <Toggle name="ownershipTransfer">Ownership transfers at the end of the lease</Toggle>
          </div>
          <Field
            name="assetModel"
            label="ROU measurement"
            options={{
              cost: 'Cost model',
              revaluation: 'Revaluation · IAS 16',
              fair: 'Investment property · IAS 40 fair value',
            }}
          />
          {!fair && (d.ownershipTransfer === 'true' || Number(d.purchaseOption?.replaceAll(',', '')) > 0) && (
            <Field name="residualAsset" label="Residual at end of useful life" />
          )}
          {!fair && (
            <Toggle name="valueOn">
              {d.assetModel === 'cost'
                ? 'Record impairments or reversals'
                : 'Enter revalued carrying amounts'}
            </Toggle>
          )}
          {(d.valueOn === 'true' || fair) && (
            <Amounts
              name="valueSeries"
              label={
                fair
                  ? 'Net fair value by period'
                  : d.assetModel === 'cost'
                    ? 'Recoverable amounts by period'
                    : 'Revalued amounts by period'
              }
              placeholder={d.assetModel === 'cost' ? '2=45000, 4=31000R' : '2=45000, 4=31000'}
              hint={
                d.assetModel === 'cost'
                  ? 'Enter period number and recoverable amount after depreciation. Add R for a justified reversal. For a cash-generating unit, use the amount allocated to this asset.'
                  : 'Enter period number and value after depreciation. Apply the policy to the appropriate class. For IAS 40 enter the adjusted ROU fair value at each reporting date and zero at expiry if returned.'
              }
            />
          )}
        </Options>
      )}
      <Options title="Variable payments & sublease income" open={variable || d.subletOn === 'true'}>
        <div className="col-span-full">
          <Toggle name="variableOn">Sales, usage or other contingent rent</Toggle>
        </div>
        {variable && (
          <>
            <Field
              name="variableBasis"
              label="Variable payment basis"
              options={{ amount: 'Actual amounts', sales: 'Percentage of sales' }}
            />
            <Field
              name="variableSettlement"
              label="Payment status"
              options={{ cash: 'Paid at each period end', payable: 'Accrued and unpaid' }}
            />
            {d.variableBasis === 'sales' && <Field name="salesRate" label="Share of sales (%)" />}
            <Amounts
              name="variableSeries"
              label={d.variableBasis === 'sales' ? 'Sales by period' : 'Variable expense by period'}
              hint="Enter one amount per final period. Use 0 for untriggered amounts. Expense is recognised at period end, outside the lease liability."
            />
          </>
        )}
        <div className="col-span-full">
          <Toggle name="subletOn">Operating sublease income earned and received</Toggle>
        </div>
        {d.subletOn === 'true' && (
          <Amounts
            name="subletSeries"
            label="Income by period"
            hint="Use the operating sublease income recognised and collected at each period end. Assess finance subleases separately."
          />
        )}
      </Options>
      {!exempt && (
        <div className="option-row">
          <Toggle name="modified">Include modifications or reassessments</Toggle>
          {d.modified === 'true' && (
            <>
              <p className="hint my-3">
                Enter changes in date order. Combine changes that take effect together. Payment frequency,
                timing and annual rate convention stay the same.
              </p>
              {d.reviewOldScope === 'true' && (
                <p className="notice my-3">
                  This saved lease predates the distinction between physical and time reductions. Check the
                  physical share below.{' '}
                  <button type="button" className="guide-link" onClick={() => set('reviewOldScope', 'false')}>
                    Confirm percentage
                  </button>
                </p>
              )}
              {Array.from({ length: total }, (_, i) => (
                <ChangeForm key={i} i={i} total={total} />
              ))}
              {total < 60 && (
                <button type="button" className="secondary mt-3" onClick={() => set('addEvent', 'true')}>
                  <Plus size={16} />
                  Add another change
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
