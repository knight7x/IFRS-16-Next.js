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

    // Main Backgrounds
    content = content.replace(/dark:bg-slate-900/g, 'dark:bg-[#050C12]');
    
    // Cards & Panels
    content = content.replace(/dark:bg-slate-800/g, 'dark:bg-[#0B1A28]');
    
    // Borders
    content = content.replace(/dark:border-slate-700/g, 'dark:border-slate-800/80');

    // Fix Input Fields
    content = content.replace(/(<(?:input|select)[\s\S]*?className=["'][^"']*)(["'])/g, (match, p1, p2) => {
      let newClasses = p1;
      if (!newClasses.includes('dark:text-white')) newClasses += ' dark:text-white';
      if (!newClasses.includes('dark:placeholder-slate-400')) newClasses += ' dark:placeholder-slate-400';
      if (!newClasses.includes('dark:border-slate-600') && !newClasses.includes('dark:border-slate-700')) {
        // If it already has some border color class for dark mode, maybe don't override, or replace it.
        // Actually, let's just make sure it's legible.
      }
      return newClasses + p2;
    });

    fs.writeFileSync(file, content, 'utf8');
  }
});
console.log('done updating styles');
