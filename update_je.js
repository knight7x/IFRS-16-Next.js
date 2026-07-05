const fs = require('fs');
const file = 'components/JournalEntries.tsx';
let content = fs.readFileSync(file, 'utf8');

const targetBlock = `          {(() => {
            let lastDate = "";
            return entries.map((entry, i) => {
              if (entry.isHeader) {
                return (
                  <tr key={i} className="bg-slate-50 dark:bg-[#030303] border-b border-slate-200 dark:border-[#343536]">
                    <td colSpan={4} className="h-4"></td>
                  </tr>
                );
              }
              
              let displayDate = "";
              if (entry.date) {
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
              } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                // It's a new debit row (e.g. start of a new pair), so show the rolling date
                displayDate = lastDate;
              }
              
              return (
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#272729]">`;

const replacementBlock = `          {(() => {
            let lastDate = "";
            let lastWasSpacer = true;
            const rows: JSX.Element[] = [];

            entries.forEach((entry, i) => {
              if (entry.isHeader) {
                if (!lastWasSpacer) {
                  rows.push(
                    <tr key={\`spacer-\${i}\`} className="bg-slate-50 dark:bg-[#030303] border-b border-slate-200 dark:border-[#343536]">
                      <td colSpan={4} className="h-4"></td>
                    </tr>
                  );
                  lastWasSpacer = true;
                }
                return;
              }
              
              let displayDate = "";
              if (entry.date) {
                if (!lastWasSpacer && rows.length > 0) {
                  rows.push(
                    <tr key={\`spacer-date-\${i}\`} className="bg-slate-50 dark:bg-[#030303] border-b border-slate-200 dark:border-[#343536]">
                      <td colSpan={4} className="h-4"></td>
                    </tr>
                  );
                }
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
                lastWasSpacer = false;
              } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                // It's a new debit row (e.g. start of a new pair), so show the rolling date
                displayDate = lastDate;
                lastWasSpacer = false;
              } else {
                lastWasSpacer = false;
              }
              
              rows.push(
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#272729]">`;

if (content.includes(targetBlock)) {
    content = content.replace(targetBlock, replacementBlock);
    
    // Also need to replace the end of map to return rows
    const endTarget = `                </tr>
              );
            });
          })()}`;
    const endReplacement = `                </tr>
              );
            });
            return rows;
          })()}`;
    content = content.replace(endTarget, endReplacement);
    
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated JournalEntries.tsx');
} else {
    console.log('Target block not found in JournalEntries.tsx');
}
