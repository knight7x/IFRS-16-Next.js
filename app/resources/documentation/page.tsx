import Guide from '@/components/Guide';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/resources/documentation');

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
          'For 18 monthly payments, enter 1.5 years and Monthly. You can also enter 18 months or 18 payment periods. The term must contain a whole number of periods. Amounts accept commas as thousands separators. Enter 0 for a zero rate.\nAdvance means payment on the first day of each period. Arrears means payment on the last day. The start date anchors each boundary, clamped to the end of a shorter month. Periods end the day before the next boundary.\nA nominal annual rate is divided by the number of periods per year. An effective annual rate is converted by compounding. For instance, 12% nominal gives 1% monthly.',
          'lessee-parameters',
        ],
        [
          'Reading a schedule',
          'The opening liability excludes a commencement payment. That payment increases asset cost and appears in the opening journal. The interest column uses the unpaid balance during each period. Net reduction includes any final settlement less interest.\nAmounts are calculated at full precision and displayed to two decimals. Each journal is balanced to the cent. An amount in parentheses is negative.',
          'understanding-output',
        ],
        [
          'Exploring the results',
          'Choose a point on the balance chart to inspect the calculation and its journal entries. Follow a linked entry to the matching row in the schedule.\nUse Find in table to locate a date, amount or account. Focus mode gives the table more space. Press Escape to return to the full page.\nGuests can explore History and Disclosures with examples. Sign in to use your saved calculations.',
          'exploring-results',
        ],
        [
          'Lessee changes',
          'Choose a date at the start of a later payment period. Enter the revised term remaining from that date. A CPI change uses the original rate. A floating rate reset uses the revised rate. Both keep the remaining term.\nFor a partial surrender, enter only the physical share given up. A shorter contractual term is measured separately. Enter 100% for full termination. A separately priced additional right is measured independently if the paragraph 44 conditions are met. Add changes in date order, one per payment boundary. Open the Changes table to see the liability before and after each advance.',
          'modification-types',
        ],
        [
          'Lessor terms and income',
          'Use Load example to see a worked finance, manufacturer or dealer, or operating lease. Enter fixed receipts at the commencement index. A schedule such as 0, 10000 x 2 means a rent-free first period followed by two receipts of 10,000. Annual increases apply on each lease anniversary. Separate services using relative stand-alone prices where appropriate. Usage amounts and differences from the initial index are settled at period ends.\nFor a finance lease, enter the full qualifying guarantee and only the excess residual as unguaranteed. Use Settlement to distinguish cash from the returned asset. Enter a price for a purchase option only if exercise is reasonably certain. Use an assessed term consistent with the terminal option.\nFor operating leases, net rent and direct costs use the same income pattern. For investment property under the IAS 40 fair value model, supply a property valuation at each reporting period end excluding accrued or prepaid rent.',
          'lessor-parameters',
        ],
        [
          'Lessor changes and allowances',
          'Select one change effective at the beginning of a later payment period. Enter the number of periods remaining from that date, including the effective period. New receipts are level and keep the original frequency and timing. The remaining service split is unchanged. Future changes do not alter earlier maturity reports.\nAssess the modification before entering it. For a separate addition, confirm the extra asset and commensurate stand-alone price. For a continuing finance lease, confirm the IFRS 9 asset remains recognised and the terminal terms are unchanged. A replacement operating lease starts with the preceding net investment. For an operating extension, existing rent accruals and direct costs carry forward.\nFor finance leases, enter IFRS 9 allowance balances such as 0=800, 1=600. This sets the initial allowance at 800 and the first closing allowance at 600. The engine assumes full collection. Model defaults, credit-impaired assets, forgiveness of amounts already due, mid-period modifications and derecognition separately.',
          'lessor-changes',
        ],
        [
          'Sale and leaseback',
          'Start with the IFRS 15 control assessment and document repurchase terms. If control stays with the seller, enter the loan repayments and any final balloon. An optional remaining life continues straight-line depreciation on the existing asset.\nFor a sale, select the more readily determinable difference using either asset fair value or the present value of comparable rent. Above-market proceeds create extra financing. The asset value method also accepts a separate loan rate. Below-market proceeds create prepaid rent.\nFor turnover or usage rent, enter the variable part in arrears. Enter initial estimates for every period and actual amounts from period one. Blank future periods use forecasts. Use Example 25 to compare expected and equal payments. The Variable rent table reconciles cash to the liability schedule.\nChoose buyer accounting to see separate entries for a finance or operating lease. For a single index reset, rent change or surrender, use fixed payments and seller-only reporting.',
          'sale-parameters',
        ],
        [
          'Reports and Excel',
          'Sign in to use your schedules in Disclosures and download Excel workbooks. Choose a reporting date. The default year begins after the previous annual close, including leap-year February ends. Enter a different start date for an interim report. Interest and depreciation are prorated by actual days within a payment period. Journals split at reporting boundaries. The cash flow extract applies payments to accrued interest first. Classify interest paid under the applicable IAS 7 requirements.\nDisclosures recalculates the selected contracts for each period. Compare the prior year against the issued statements. Export the note, lease register, contract details and review notes to Excel. Export any entity-specific notes before leaving Disclosures. The Excel menu offers a formula workpaper and a values-only copy. The same choice is available from History.\nStart on Overview. Follow the links to the schedules and Checks. Blue figures let you test inputs. Use the periodic rate and level rent on Inputs, individual amounts on Payment inputs for uneven payments, or the rent schedule for operating leases. Separate leases have their own sheets. A rate is per payment period.\nThe workpaper keeps the original journal postings, reporting extracts and accounting assessments. Use the Checks sheet to compare workbook results with the figures at export. Open Journal checks to see whether each entry balances. Change contractual terms in the calculator and export a fresh file before posting.\nIn the disclosure workpaper, line IDs match each book, section and item to Contract detail. Totals use rounded amounts for each reporting period. Filter Contract detail by line ID to trace a figure.',
          'excel-export',
        ],
        [
          'Drafts and history',
          'Guest drafts stay within the current browser tab. Recent retains your last ten signed-in calculations and skips an immediate repeat. Give each lease a unique reference. Select one version per lease for the same entity and currency to prepare combined disclosures. Check that all contracts are included. You can rename references and delete entries in History. Open a history entry to calculate it again with the current engine. Clear all clears browser drafts for all three calculators. It leaves account history intact.',
          'faq',
        ],
        [
          'Lease portfolios and version history',
          'After calculating a schedule, choose Save to portfolio. You can also save a copy from History → Recent. Create a named portfolio for one entity and currency. Give each contract a unique reference. A portfolio keeps its leases separately from the ten recent calculations.\nOpen History → Portfolios and choose a lease. Edit the inputs, calculate the schedule and choose Save version. Add a note to explain the change. Use Versions to compare older inputs and amounts with the current version. Both use the current calculator. Export a workpaper if you need the original figures. Restoring an earlier version adds a new version and keeps the others.\nSelect active leases to prepare a combined note using the latest saved version of each lease. Archive a lease to exclude it from this list. To delete a lease and its versions permanently, open Archived and confirm deletion. This leaves Recent, drafts and downloaded copies unchanged.',
          'portfolios',
        ],
      ]}
    />
  );
}
