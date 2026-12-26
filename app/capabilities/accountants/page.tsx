import Guide from '@/components/Guide';

export const metadata = {
  title: 'Prepare lease entries for the close | LeaseAccounting',
  description:
    'Use the payment schedule to reconcile lease interest, cash paid and the right-of-use carrying amount for one contract.',
};

export default function Page() {
  return (
    <Guide
      group="Capabilities"
      title={'Prepare lease entries for the close'}
      intro={
        'Use the payment schedule to reconcile lease interest, cash paid and the right-of-use carrying amount for one contract.'
      }
      mode="lessee"
      reference={'IFRS 16, paragraphs 29–38 and 47–60.'}
      sections={[
        [
          'Set the reporting date',
          'Enter the entity name and reporting date. Payments in advance reduce the balance before interest. Arrears are applied at the end of the period.',
        ],
        [
          'Review the journal',
          'Compare the opening asset and liability to the agreement. Check the separate cash, direct cost, incentive and restoration lines. Interest and depreciation are accrued at period end.',
        ],
        [
          'Reconcile the year',
          'Sign in to generate a rolling annual extract. Partial periods use actual days. The contractual maturity analysis uses payment dates and reconciles the undiscounted amounts to the carrying amount.',
        ],
        [
          'Save a workpaper',
          'The Excel export contains numeric values, the schedule and dated entries. Recalculate after editing inputs. Record any manual adjustments, taxes or impairment entries separately.',
        ],
      ]}
    />
  );
}
