const fs = require('fs');

const files = [
    'components/LessorCalculator.tsx',
    'components/LesseeCalculator.tsx',
    'components/SaleAndLeaseback.tsx'
];

for (const file of files) {
    let content = fs.readFileSync(file, 'utf8');

    const targetBlock = `    result.journalEntries.forEach(entry => {
        if (entry.isHeader) {
            aoaJ.push([]);
        } else {
            let displayDate = "";
            if (entry.date) {
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
            } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                displayDate = lastDate;
            }`;

    const replacementBlock = `    result.journalEntries.forEach(entry => {
        if (entry.isHeader) {
            if (aoaJ.length > 1 && aoaJ[aoaJ.length - 1].length > 0) {
                aoaJ.push([]);
            }
        } else {
            let displayDate = "";
            if (entry.date) {
                if (aoaJ.length > 1 && aoaJ[aoaJ.length - 1].length > 0) {
                    aoaJ.push([]);
                }
                lastDate = formatDisplayDate(entry.date);
                displayDate = lastDate;
            } else if (!entry.isCredit && entry.debit !== null && entry.debit !== undefined) {
                displayDate = lastDate;
            }`;

    if (content.includes(targetBlock)) {
        content = content.replace(targetBlock, replacementBlock);
        fs.writeFileSync(file, content, 'utf8');
        console.log(`Updated ${file}`);
    } else {
        console.log(`Target block not found in ${file}`);
    }
}
