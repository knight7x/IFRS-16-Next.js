import { starter, scenarioDraft } from './scenarios';
import type { Mode } from './types';
import type { Saved } from './history';

// These examples are independent of browser drafts and signed-in history.
const examples: [Mode, string, string, string][] = [
  ['lessee', 'OFF-001', 'Head office', 'Property'],
  ['lessee', 'VAN-004', 'Delivery vehicles', 'Vehicles'],
  ['lessor', 'EQ-002', 'Equipment portfolio', 'Equipment'],
  ['saleandleaseback', 'WH-003', 'Warehouse transfer', 'Property'],
];
export const sampleLeases: Saved[] = examples.map(([mode, code, name, assetClass], i) => ({
  mode,
  id: 'example-' + code,
  createdAt: new Date(Date.UTC(2028, 0, 5 - i)),
  draft: {
    ...scenarioDraft(starter[mode]),
    entityName: 'Orchard Limited',
    leaseReference: code + ' · ' + name,
    assetClass,
    reportingDate: '2027-12-31',
    ...(code === 'VAN-004' ? { leasePayment: '4500', timing: 'arrears', leaseTerm: '4', ibr: '8' } : {}),
  },
}));
