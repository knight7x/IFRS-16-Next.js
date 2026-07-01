"use client";

import { useEffect, useState } from "react";
import { getCalculations } from "@/app/actions";

export default function HistoryTab() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const result = await getCalculations();
        setData(result);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="bg-white dark:bg-[#1A1A1B] p-6 rounded-lg shadow-sm border border-slate-200 dark:border-[#343536]">
      <h3 className="text-lg font-bold text-[#0B2545] dark:text-[#D7DADC] mb-4">Calculation History</h3>
      {loading ? (
        <p className="text-slate-500">Loading history...</p>
      ) : data.length === 0 ? (
        <p className="text-slate-500">No calculations saved yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-[#272729] text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-[#424445]">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entity Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Currency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#343536]">
              {data.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-[#272729]">
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#0B2545] dark:text-slate-200">
                    {row.entityName || "Company Limited"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400 capitalize">
                    {row.calcType}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {row.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
