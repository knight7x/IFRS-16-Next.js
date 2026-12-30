import { ReadingPage } from '@/components/ReadingPage';

export const metadata = {
  title: 'About the Architect | LeaseAccounting.software',
  description:
    'A CA Finalist at ICAP built LeaseAccounting.software during CFAP exam preparation to check IFRS 16 schedules and journals.',
};

export default function TheArchitectPage() {
  return (
    <ReadingPage
      group="About"
      title="The Architect"
      intro="A CA Finalist built this calculator while studying for the CFAP exams at the Institute of Chartered Accountants of Pakistan."
      action={['Get in touch', '/about/contact']}
      chapters={[
        {
          id: 'origins',
          heading: 'How it started',
          body: (
            <>
              <div>
                <p>
                  The calculator grew out of a practical problem during revision. Changing the timing of one
                  payment meant rebuilding the liability schedule, depreciation and journal entries by hand.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'purpose',
          heading: 'Why This Exists',
          body: (
            <>
              <div>
                <p>
                  A lease question can start with a simple payment stream and then introduce a purchase
                  option, a rent change or an early termination. Students need to see which figures change and
                  why.
                </p>
                <p>
                  The calculator keeps the schedule and the journal entries together so students, accountants
                  and auditors can trace the effect of each assumption.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'features',
          heading: 'What Was Built',
          body: (
            <>
              <div>
                <p>The original lessee calculator now includes these features.</p>
                <ul>
                  <li>
                    <strong>Lessee accounting</strong> including modifications and reassessments
                  </li>
                  <li>
                    <strong>Lessor accounting</strong> for both financier and manufacturer/dealer lessors
                  </li>
                  <li>
                    <strong>Sale and leaseback</strong> with fair value adjustments and failed-sale financing
                  </li>
                  <li>
                    <strong>Financial statement extracts</strong> from the underlying schedule
                  </li>
                  <li>
                    <strong>Excel workpaper export</strong> with accounting number format
                  </li>
                  <li>
                    <strong>Searchable reporting currencies</strong>
                  </li>
                  <li>
                    <strong>Advanced Day-1 parameters</strong> including IDC, incentives, and dismantling
                    provisions
                  </li>
                </ul>
              </div>
            </>
          ),
        },
        {
          id: 'philosophy',
          heading: 'The Philosophy',
          body: (
            <>
              <div>
                <p>
                  Worked examples let you compare the results against your own workings. The tests cover
                  present values, changes in lease terms, accounting entries and reporting dates.
                </p>
                <p>
                  The tool is free for students and practitioners. Review the assumptions and contract before
                  using the figures in a set of accounts.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'sources',
          heading: 'The Standard It Was Built Against',
          body: (
            <>
              <div>
                <p>
                  The original study materials included IFRS 16 Leases, Nasir Abbas FCA’s class notes, Zubair
                  Saleem’s AAFR notes and ICAP CA Final past papers.
                </p>
              </div>
            </>
          ),
        },
      ]}
    />
  );
}
