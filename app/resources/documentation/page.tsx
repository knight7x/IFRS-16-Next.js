import Guide from '@/components/Guide';

export const metadata = {
  title: 'Calculator guide | LeaseAccounting',
  description:
    'Start with a worked example or enter your own contract. A live preview appears once the required fields are valid. Choose Calculate schedule for the dated tables.',
};

export default function Page() {
  return (
    <Guide
      group="Resources"
      title={'Calculator guide'}
      intro={
        'Start with a worked example or enter your own contract. A live preview appears once the required fields are valid. Choose Calculate schedule for the dated tables.'
      }
      mode="lessee"
      reference={
        'Read the IFRS 16 guide and the original requirements before using results in financial statements.'
      }
      sections={[
        [
          'Getting started',
          'Choose Lessee, Lessor or Sale & leaseback. Use one currency per calculation. Changing the reporting currency labels the amounts without converting them. Entity name and reporting date are optional for a schedule.',
          'getting-started',
        ],
        [
          'Dates, payments and rates',
          'For 18 monthly payments, enter 1.5 years and Monthly. The lessee tab also accepts 18 months or 18 payment periods. The term must contain a whole number of periods. Amounts accept commas as thousands separators. Enter 0 for a zero rate.\nAdvance means payment on the first day of each period. Arrears means payment on the last day. The start date anchors each boundary, clamped to the end of a shorter month. Periods end the day before the next boundary.\nA nominal annual rate is divided by the number of periods per year. An effective annual rate is converted by compounding. For instance, 12% nominal gives 1% monthly.',
          'lessee-parameters',
        ],
        [
          'Reading a schedule',
          'The opening liability excludes a commencement payment. That payment increases asset cost and appears in the opening journal. The interest column uses the unpaid balance during each period. Net reduction includes any final settlement less interest.\nAmounts are calculated at full precision and displayed to two decimals. Each journal is balanced to the cent. An amount in parentheses is negative.',
          'understanding-output',
        ],
        [
          'Lessee changes',
          'Choose a date at the start of a later payment period. Enter the revised term remaining from that date. A CPI change uses the original rate. A floating rate reset uses the revised rate. Both keep the remaining term.\nFor a partial surrender, enter only the physical share given up. A shorter contractual term is measured separately. Enter 100% for full termination. A separately priced additional right is measured independently if the paragraph 44 conditions are met. Add changes in date order, one per payment boundary. Open the Changes table to see the liability before and after each advance.',
          'modification-types',
        ],
        [
          'Lessor and sale transactions',
          'For stepped lessor payments, enter one amount per period without thousands separators. For operating leases, enter annual escalation or a stepped schedule. Expense and income are spread evenly.\nThe sale and leaseback tab requires your IFRS 15 assessment. It models fixed payments and uses fair value as the benchmark. Separate finance rates and variable payments need further analysis.',
          'lessor-parameters',
        ],
        [
          'Reports and Excel',
          'Sign in to open disclosures and download Excel workbooks. A reporting date is required for the annual extract. The default year starts one day after the previous calendar anniversary. For lessees you may also enter an interim period start. Interest and depreciation are prorated by actual days within a payment period. Journals split at reporting boundaries. The cash flow extract applies payments to accrued interest first. Classify interest paid under the applicable IAS 7 requirements.\nThe workbook contains values calculated in the app. Recalculate in the app to refresh the amounts. For a separate lease, the workbook adds sheets for the additional contract.',
          'excel-export',
        ],
        [
          'Drafts and history',
          'Guest drafts stay within the current browser tab. Signed-in calculations save the inputs to history. Open a history entry to calculate it again with the current engine. Clear all clears browser drafts for all three calculators. It leaves account history intact.',
          'faq',
        ],
      ]}
    />
  );
}
