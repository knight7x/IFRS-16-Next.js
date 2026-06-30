const fs = require('fs');

const filesToUpdate = [
  'app/layout.tsx',
  'app/page.tsx',
  'components/LesseeCalculator.tsx',
  'components/LessorCalculator.tsx',
  'components/SaleAndLeaseback.tsx',
  'components/Disclosures.tsx',
  'components/KPICards.tsx',
  'components/AmortizationTable.tsx',
  'components/JournalEntries.tsx',
  'components/CurrencySelect.tsx'
];

filesToUpdate.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');

    // Make sure we don't accidentally replace already replaced ones if we re-run
    content = content.replace(/dark:bg-slate-900/g, 'dark:bg-[#050C12]');
    content = content.replace(/dark:bg-slate-800/g, 'dark:bg-[#0B1A28]');
    
    // Some borders might be dark:border-slate-700/80, let's just replace dark:border-slate-700
    // But be careful if it already is dark:border-slate-800/80
    content = content.replace(/dark:border-slate-700\b(?!\/80)/g, 'dark:border-slate-800/80');

    fs.writeFileSync(file, content, 'utf8');
  }
});
console.log('done fixing colors');
