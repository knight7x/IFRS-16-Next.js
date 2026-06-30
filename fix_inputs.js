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

    // Fix Input Fields
    content = content.replace(/(<(?:input|select)[\s\S]*?className=["'])([^"']*)/g, (match, p1, p2) => {
      let newClasses = p2;
      
      const additions = [
        'dark:bg-slate-800',
        'dark:text-white',
        'dark:border-slate-600',
        'dark:placeholder-slate-400',
        'bg-white' // ensure they have a light mode background just in case
      ];

      additions.forEach(add => {
        if (!newClasses.includes(add)) {
          newClasses += ` ${add}`;
        }
      });

      return p1 + newClasses;
    });

    fs.writeFileSync(file, content, 'utf8');
  }
});
console.log('done fixing inputs');
