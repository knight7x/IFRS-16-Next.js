'use client';
import { useState } from 'react';
import { useAuth, useClerk } from '@clerk/nextjs';
import LesseeCalculator from '@/components/LesseeCalculator';
import LessorCalculator from '@/components/LessorCalculator';
import SaleAndLeaseback from '@/components/SaleAndLeaseback';
import Disclosures from '@/components/Disclosures';
import HistoryTab from '@/components/HistoryTab';
import { scheduleStore } from '@/lib/store';

type Tab = 'lessee' | 'lessor' | 'saleandleaseback' | 'disclosures' | 'history';

export default function Home() {
  const { isSignedIn } = useAuth();
  const clerk = useClerk();
  const [activeTab, setActiveTab] = useState<Tab>('lessee');
  const [entityName, setEntityName] = useState('');
  const [reportingDate, setReportingDate] = useState('');
  const [currency, setCurrency] = useState('USD — United States Dollar');
  const [resetKey, setResetKey] = useState(0);

  const handleClearAll = () => {
    setEntityName('');
    setReportingDate('');
    setCurrency('USD — United States Dollar');
    setResetKey(prev => prev + 1);
    
    scheduleStore.lastCalcMode = null;
    scheduleStore.lesseeData = null;
    scheduleStore.lessorData = null;
    scheduleStore.slbData = null;
    scheduleStore.globalEntityName = 'Company Limited';
    scheduleStore.globalReportingDate = '';

    sessionStorage.removeItem('lessee-inputs');
    sessionStorage.removeItem('lessee-result');
    sessionStorage.removeItem('lessor-inputs');
    sessionStorage.removeItem('lessor-result');
    sessionStorage.removeItem('slb-inputs');
    sessionStorage.removeItem('slb-result');
  };

  const handleTabClick = (tab: Tab) => {
    if ((tab === 'disclosures' || tab === 'history') && !isSignedIn) {
      clerk.openSignIn();
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="flex flex-col min-w-0">
      <header className="bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-[#343536] px-8 py-5 flex flex-col md:flex-row items-start md:items-center justify-between sticky top-0 z-20 shadow-sm gap-4">
          <div>
              <h2 className="text-xl font-bold text-[#0B2545] dark:text-[#D7DADC] tracking-tight">Financial Reporting Workspace</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Manage lease liabilities, right-of-use assets, and generate audit-ready journal schedules</p>
          </div>
          <div>
             <button onClick={handleClearAll} className="px-5 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 bg-white hover:bg-slate-50 dark:bg-[#272729] dark:hover:bg-[#343536] rounded-md transition-colors border border-slate-200 dark:border-[#424445] shadow-sm flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                Clear All Values
             </button>
          </div>
      </header>

      <nav className="flex space-x-4 bg-white dark:bg-[#1A1A1B] border-b border-slate-200 dark:border-[#343536] shadow-sm px-6 pt-2 overflow-x-auto">
          <button onClick={() => handleTabClick('lessee')} className={`whitespace-nowrap px-4 py-3 text-sm transition-all duration-200 ${activeTab === 'lessee' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'font-medium border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md'}`}>
              Lessee Accounting
          </button>
          <button onClick={() => handleTabClick('lessor')} className={`whitespace-nowrap px-4 py-3 text-sm transition-all duration-200 ${activeTab === 'lessor' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'font-medium border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md'}`}>
              Lessor Accounting
          </button>
          <button onClick={() => handleTabClick('saleandleaseback')} className={`whitespace-nowrap px-4 py-3 text-sm transition-all duration-200 ${activeTab === 'saleandleaseback' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'font-medium border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md'}`}>
              Sale & Leaseback
          </button>
          <button onClick={() => handleTabClick('disclosures')} className={`whitespace-nowrap px-4 py-3 text-sm transition-all duration-200 ${activeTab === 'disclosures' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'font-medium border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md'}`}>
              Disclosures
          </button>
          <button onClick={() => handleTabClick('history')} className={`whitespace-nowrap px-4 py-3 text-sm transition-all duration-200 ${activeTab === 'history' ? 'border-b-2 border-[#134074] dark:border-sky-400 text-[#134074] dark:text-sky-400 font-semibold bg-white dark:bg-[#1A1A1B] rounded-t-md' : 'font-medium border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-[#134074] dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-[#272729] rounded-t-md'}`}>
              History
          </button>
      </nav>

      <div className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full">
        {activeTab === 'lessee' && <LesseeCalculator key={resetKey} entityName={entityName} setEntityName={setEntityName} reportingDate={reportingDate} setReportingDate={setReportingDate} currency={currency} setCurrency={setCurrency} />}
        {activeTab === 'lessor' && <LessorCalculator key={resetKey} entityName={entityName} setEntityName={setEntityName} reportingDate={reportingDate} setReportingDate={setReportingDate} currency={currency} setCurrency={setCurrency} />}
        {activeTab === 'saleandleaseback' && <SaleAndLeaseback key={resetKey} entityName={entityName} setEntityName={setEntityName} reportingDate={reportingDate} setReportingDate={setReportingDate} currency={currency} setCurrency={setCurrency} />}
        {activeTab === 'disclosures' && <Disclosures key={resetKey} entityName={entityName} reportingDate={reportingDate} setEntityName={setEntityName} setReportingDate={setReportingDate} />}
        {activeTab === 'history' && <HistoryTab setActiveTab={setActiveTab} setEntityName={setEntityName} setReportingDate={setReportingDate} setCurrency={setCurrency} />}
      </div>
    </div>
  );
}
