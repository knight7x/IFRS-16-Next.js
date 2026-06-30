'use client';

import React, { useState, useEffect } from 'react';
import { useUser, SignInButton } from '@clerk/nextjs';
import { formatDisplayDate } from '@/lib/formatters';

interface SavedSchedule {
  id: number;
  name: string;
  calc_type: string;
  inputs: any;
  result: any;
  created_at: string;
}

interface Props {
  setActiveTab: (tab: 'lessee' | 'lessor' | 'saleandleaseback' | 'disclosures' | 'history') => void;
  setResetKey: React.Dispatch<React.SetStateAction<number>>;
  setEntityName: (name: string) => void;
  setReportingDate: (date: string) => void;
  setCurrency: (currency: string) => void;
}

export default function SavedSchedules({ setActiveTab, setResetKey, setEntityName, setReportingDate, setCurrency }: Props) {
  const { isLoaded, isSignedIn } = useUser();
  const [schedules, setSchedules] = useState<SavedSchedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRefresh = async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/schedules');
      if (!res.ok) {
        throw new Error('Failed to fetch schedules');
      }
      const data = await res.json();
      setSchedules(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while loading schedules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      const fetchSchedules = async () => {
        setTimeout(() => {
          setLoading(true);
          setError(null);
        }, 0);
        try {
          const res = await fetch('/api/schedules');
          if (!res.ok) {
            throw new Error('Failed to fetch schedules');
          }
          const data = await res.json();
          setTimeout(() => {
            setSchedules(data);
          }, 0);
        } catch (err: any) {
          console.error(err);
          setTimeout(() => {
            setError(err.message || 'An error occurred while loading schedules.');
          }, 0);
        } finally {
          setTimeout(() => {
            setLoading(false);
          }, 0);
        }
      };
      fetchSchedules();
    }
  }, [isLoaded, isSignedIn]);

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this saved workpaper?')) return;
    try {
      const res = await fetch(`/api/schedules?id=${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw new Error('Failed to delete schedule');
      }
      setSchedules(prev => prev.filter(s => s.id !== id));
    } catch (err: any) {
      alert(err.message || 'Error deleting schedule');
    }
  };

  const handleLoad = (schedule: SavedSchedule) => {
    try {
      // Determine keys based on calc_type
      let inputKey = '';
      let resultKey = '';
      let targetTab: 'lessee' | 'lessor' | 'saleandleaseback' = 'lessee';

      if (schedule.calc_type === 'lessee') {
        inputKey = 'lessee-inputs';
        resultKey = 'lessee-result';
        targetTab = 'lessee';
      } else if (schedule.calc_type === 'lessor') {
        inputKey = 'lessor-inputs';
        resultKey = 'lessor-result';
        targetTab = 'lessor';
      } else if (schedule.calc_type === 'saleandleaseback') {
        inputKey = 'slb-inputs';
        resultKey = 'slb-result';
        targetTab = 'saleandleaseback';
      }

      // Restore to sessionStorage
      sessionStorage.setItem(inputKey, JSON.stringify(schedule.inputs));
      sessionStorage.setItem(resultKey, JSON.stringify(schedule.result));

      // Restore parent global filters if present in inputs
      if (schedule.inputs.entityName !== undefined) setEntityName(schedule.inputs.entityName);
      if (schedule.inputs.reportingDate !== undefined) setReportingDate(schedule.inputs.reportingDate);
      if (schedule.inputs.currency !== undefined) setCurrency(schedule.inputs.currency);

      // Trigger re-mount & Tab Switch
      setResetKey(prev => prev + 1);
      setActiveTab(targetTab);
    } catch (err) {
      console.error('Error loading schedule:', err);
      alert('Failed to load schedule contents.');
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#134074]"></div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-2xl p-8 max-w-xl mx-auto text-center shadow-lg my-12">
        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-[#0B2545] dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[#0B2545] dark:text-[#D7DADC] mb-3">Saved Workpapers Locked</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md mx-auto leading-relaxed text-sm">
          Sign in to your free secure account to save calculations, track audit schedules, and access your IFRS 16 compliance portfolio from any device.
        </p>
        <SignInButton mode="modal">
          <button className="w-full bg-[#0B2545] text-white hover:bg-[#134074] dark:bg-sky-500 dark:hover:bg-sky-400 font-bold py-3.5 px-6 rounded-xl transition shadow-md">
            Sign In to Unlock Portfolio
          </button>
        </SignInButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#0B2545] dark:text-[#D7DADC]">Saved Audit Portfolio</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage and reload your saved IFRS 16 compliance workpapers directly from the Neon Cloud database</p>
        </div>
        <button 
          onClick={handleRefresh} 
          disabled={loading}
          className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#272729] rounded-lg transition"
          title="Refresh List"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H17" />
          </svg>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 rounded-xl p-4 text-sm flex gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div>{error}</div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 bg-slate-100 dark:bg-[#1A1A1B] rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : schedules.length === 0 ? (
        <div className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v3m-9 1V4a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="font-semibold text-slate-800 dark:text-[#D7DADC] text-base">No Saved Workpapers Yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
            Run any Lessee, Lessor, or Sale & Leaseback calculation and click the <strong>💾 Save Schedule</strong> button to preserve your workpaper.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {schedules.map((schedule) => (
            <div 
              key={schedule.id}
              className="bg-white dark:bg-[#1A1A1B] border border-slate-200 dark:border-[#343536] rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-600 transition shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              id={`schedule-card-${schedule.id}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#0B2545] dark:text-[#D7DADC]">{schedule.name}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    schedule.calc_type === 'lessee' 
                      ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30'
                      : schedule.calc_type === 'lessor'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                      : 'bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/30'
                  }`}>
                    {schedule.calc_type === 'lessee' ? 'Lessee' : schedule.calc_type === 'lessor' ? 'Lessor' : 'Sale & Leaseback'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>Entity: <strong className="text-slate-700 dark:text-slate-300">{schedule.inputs.entityName || 'Company Limited'}</strong></span>
                  <span>•</span>
                  <span>Currency: <strong className="text-slate-700 dark:text-slate-300">{schedule.inputs.currency?.split(' — ')[0] || 'USD'}</strong></span>
                  <span>•</span>
                  <span>Saved: <strong className="text-slate-700 dark:text-slate-300">{new Date(schedule.created_at).toLocaleDateString()}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button 
                  onClick={() => handleLoad(schedule)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition"
                  id={`load-button-${schedule.id}`}
                >
                  📥 Load
                </button>
                <button 
                  onClick={() => handleDelete(schedule.id)}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"
                  id={`delete-button-${schedule.id}`}
                  title="Delete"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
