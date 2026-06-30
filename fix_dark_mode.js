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

files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/dark:bg-slate-800 dark:bg-slate-100/g, 'dark:bg-slate-800');
    content = content.replace(/dark:text-slate-800 dark:text-slate-200/g, 'dark:text-slate-200');
    content = content.replace(/dark:text-slate-900 dark:text-slate-100/g, 'dark:text-slate-100');
    content = content.replace(/dark:hover:text-\\[#134074\\] dark:hover:text-sky-400/g, 'dark:hover:text-sky-400');
    content = content.replace(/dark:hover:bg-slate-50 dark:hover:bg-slate-700\/50/g, 'dark:hover:bg-slate-700');
    content = content.replace(/dark:bg-slate-50 dark:bg-slate-900/g, 'dark:bg-slate-900');
    content = content.replace(/hover:bg-slate-50 dark:bg-slate-900/g, 'hover:bg-slate-50 dark:hover:bg-slate-800');
    content = content.replace(/dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800/g, 'dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800');

    fs.writeFileSync(file, content, 'utf8');
  }
});
console.log('fixed');
