import { sampleLeases } from '../reviewExamples';
import { run } from '../workspace';
import { workpaper } from './index';

// The public file and the pricing page are built from the same fictional lease.
// This entry point deliberately accepts no input from a request or session.
export function officeSample() {
  const { mode, draft } = sampleLeases.find((lease) => lease.id === 'example-OFF-001')!;
  const schedule = run(mode, draft);
  return {
    draft,
    schedule,
    book: workpaper(schedule, draft.entityName, draft.reportingDate, draft.leaseReference),
  };
}
