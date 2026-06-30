import { LesseeResult, LessorResult, SLBResult } from './types';

export const scheduleStore = {
  lastCalcMode: null as 'lessee' | 'lessor' | 'saleandleaseback' | null,
  lesseeData: null as LesseeResult | null,
  lessorData: null as LessorResult | null,
  slbData: null as SLBResult | null,
  globalEntityName: 'Company Limited',
  globalReportingDate: ''
};

// We can use a simple event emitter to notify changes if needed, 
// but since the user clicks "Calculate" then switches tabs, it should be fine to just read it.
