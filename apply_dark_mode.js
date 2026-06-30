const fs = require('fs');
const files = [
  'app/layout.tsx',
  'app/page.tsx',
  'components/KPICards.tsx',
  'components/LesseeCalculator.tsx',
  'components/LessorCalculator.tsx',
  'components/SaleAndLeaseback.tsx',
  'components/Disclosures.tsx',
  'components/AmortizationTable.tsx',
  'components/JournalEntries.tsx',
  'components/CurrencySelect.tsx'
];

const replacements = [
  { regex: /\bbg-slate-50\b(?! dark:)/g, replace: 'bg-slate-50 dark:bg-slate-900' },
  { regex: /\bbg-white\b(?! dark:)/g, replace: 'bg-white dark:bg-slate-800' },
  { regex: /\bborder-slate-200\b(?! dark:)/g, replace: 'border-slate-200 dark:border-slate-700' },
  { regex: /\bborder-slate-300\b(?! dark:)/g, replace: 'border-slate-300 dark:border-slate-600' },
  { regex: /text-\[\#0B2545\](?! dark:)/g, replace: 'text-[#0B2545] dark:text-white' },
  { regex: /\btext-slate-500\b(?! dark:)/g, replace: 'text-slate-500 dark:text-slate-400' },
  { regex: /\btext-slate-700\b(?! dark:)/g, replace: 'text-slate-700 dark:text-slate-300' },
  { regex: /border-\[\#134074\](?! dark:)/g, replace: 'border-[#134074] dark:border-sky-400' },
  { regex: /text-\[\#134074\](?! dark:)/g, replace: 'text-[#134074] dark:text-sky-400' },
  { regex: /\bhover:bg-slate-50\b(?! dark:)/g, replace: 'hover:bg-slate-50 dark:hover:bg-slate-700\/50' },
  { regex: /hover:text-\[\#134074\](?! dark:)/g, replace: 'hover:text-[#134074] dark:hover:text-sky-400' },
  { regex: /\bbg-slate-100\b(?! dark:)/g, replace: 'bg-slate-100 dark:bg-slate-700' },
  { regex: /\bborder-slate-100\b(?! dark:)/g, replace: 'border-slate-100 dark:border-slate-600' },
  { regex: /\bbg-emerald-50\b(?! dark:)/g, replace: 'bg-emerald-50 dark:bg-emerald-900\/30' },
  { regex: /\btext-emerald-700\b(?! dark:)/g, replace: 'text-emerald-700 dark:text-emerald-400' },
  { regex: /\bborder-emerald-200\b(?! dark:)/g, replace: 'border-emerald-200 dark:border-emerald-800' },
  { regex: /border-t-\[\#0B2545\](?! dark:)/g, replace: 'border-t-[#0B2545] dark:border-t-sky-400' },
  { regex: /\btext-slate-800\b(?! dark:)/g, replace: 'text-slate-800 dark:text-slate-200' },
  { regex: /\btext-slate-600\b(?! dark:)/g, replace: 'text-slate-600 dark:text-slate-300' },
  { regex: /\btext-slate-900\b(?! dark:)/g, replace: 'text-slate-900 dark:text-slate-100' },
  { regex: /\bbg-slate-800\b(?! dark:)/g, replace: 'bg-slate-800 dark:bg-slate-100' },
  { regex: /\btext-[#134074]\b(?! dark:)/g, replace: 'text-[#134074] dark:text-sky-400' }
];

files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    replacements.forEach(r => {
      content = content.replace(r.regex, r.replace);
    });
    fs.writeFileSync(file, content, 'utf8');
  }
});
console.log('done');
