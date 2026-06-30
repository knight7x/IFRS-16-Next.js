const fs = require('fs');

const components = ['components/LesseeCalculator.tsx', 'components/LessorCalculator.tsx', 'components/SaleAndLeaseback.tsx'];

// We need to implement UPGRADE A and UPGRADE B for Excel export
// Here we will do some clever regex to replace the aoa building logic

components.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Remove old autofit function if it exists to replace it cleanly
    content = content.replace(/function autoFitColumns[\s\S]*?\}\n/, '');

    const excelHelpers = `
  const moneyCell = (value: number) => ({ v: value, t: 'n', z: '#,##0.00' });
  const textCell = (value: string) => ({ v: value, t: 's' });
  const headerCell = (value: string) => ({ v: value, t: 's', s: { font: { bold: true } } });

  function autoFitColumns(ws: XLSX.WorkSheet, data: (any)[][]): void {
    const colWidths: number[] = [];
    data.forEach(row => {
      row.forEach((cell, colIdx) => {
        const cellStr = cell && cell.v != null ? String(cell.v) : String(cell);
        const len = cellStr.length;
        if (!colWidths[colIdx] || len > colWidths[colIdx]) colWidths[colIdx] = len;
      });
    });
    ws['!cols'] = colWidths.map(w => ({ wch: Math.min(Math.max(w + 3, 10), 40) }));
  }
`;
    // Insert helpers into exportToExcel
    content = content.replace(/const exportToExcel = \(\) => \{/g, 'const exportToExcel = () => {\n' + excelHelpers);

    // Now fix aoa variables
    
    // 1. Lessee Liability
    content = content.replace(/aoaLiab\.push\(\[formatDisplayDate\(r\.date\), r\.period, r\.openingBalance \?\? r\.opening, r\.interest, r\.payment, r\.closingBalance \?\? r\.closing\]\);/g,
        'aoaLiab.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.openingBalance ?? r.opening), moneyCell(r.interest), moneyCell(r.payment), moneyCell(r.closingBalance ?? r.closing)]);');

    // 2. Lessee ROU
    content = content.replace(/aoaRou\.push\(\[formatDisplayDate\(r\.date\), r\.period, r\.opening, r\.depreciation, r\.closing\]\);/g,
        'aoaRou.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening), moneyCell(r.depreciation), moneyCell(r.closing)]);');

    // 3. Journal Entries (all files)
    content = content.replace(/aoaJ\.push\(\[entry\.date \? formatDisplayDate\(entry\.date\) : '', entry\.account, entry\.debit, entry\.credit\]\);/g,
        'aoaJ.push([textCell(entry.date ? formatDisplayDate(entry.date) : ""), textCell(entry.account), moneyCell(entry.debit), moneyCell(entry.credit)]);');
    content = content.replace(/aoaJ\.push\(\[\n\s*entry\.date \? formatDisplayDate\(entry\.date\) : '',\n\s*entry\.account,\n\s*entry\.debit,\n\s*entry\.credit\n\s*\]\);/g, 
        'aoaJ.push([textCell(entry.date ? formatDisplayDate(entry.date) : ""), textCell(entry.account), moneyCell(entry.debit), moneyCell(entry.credit)]);');

    // 4. Lessor Operating
    content = content.replace(/aoaOp\.push\(\[formatDisplayDate\(r\.date\), r\.period, r\.opening, r\.income, r\.cash, r\.netChange, r\.closing\]\);/g,
        'aoaOp.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening), moneyCell(r.income), moneyCell(r.cash), moneyCell(r.netChange), moneyCell(r.closing)]);');

    content = content.replace(/aoaDep\.push\(\[formatDisplayDate\(r\.date\), r\.period, r\.opening, r\.depreciation, r\.closing\]\);/g,
        'aoaDep.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening), moneyCell(r.depreciation), moneyCell(r.closing)]);');

    // 5. Lessor Finance
    content = content.replace(/aoaFin\.push\(\[formatDisplayDate\(r\.date\), r\.period, r\.opening, r\.interest, r\.payment, r\.principal, r\.closing\]\);/g,
        'aoaFin.push([textCell(formatDisplayDate(r.date)), textCell(String(r.period)), moneyCell(r.opening), moneyCell(r.interest), moneyCell(r.payment), moneyCell(r.principal), moneyCell(r.closing)]);');
    
    // Call autoFitColumns
    content = content.replace(/const wsLiability = XLSX\.utils\.aoa_to_sheet\(aoaLiab\);\n\s*autoFitColumns\(wsLiability, aoaLiab as any\);/g, 'const wsLiability = XLSX.utils.aoa_to_sheet(aoaLiab);');
    
    // Clean up if apply_fixes appended it before
    content = content.replace(/const ws(.*?) = XLSX\.utils\.aoa_to_sheet\((.*?)\);\n\s*autoFitColumns\(ws.*?, .*? as any\);/g, 'const ws$1 = XLSX.utils.aoa_to_sheet($2);\n    autoFitColumns(ws$1, $2);');
    
    // Add autoFitColumns for everything that doesn't have it
    content = content.replace(/const ws(.*?) = XLSX\.utils\.aoa_to_sheet\((.*?)\);\n\s*XLSX\.utils\.book_append_sheet/g, 'const ws$1 = XLSX.utils.aoa_to_sheet($2);\n    autoFitColumns(ws$1, $2);\n    XLSX.utils.book_append_sheet');

    // Make sure headers are string cells if we want, but simple aoa_to_sheet handles primitive strings fine.
    
    fs.writeFileSync(file, content, 'utf8');
});

// App Page Tab styling Fix C
const appPage = 'app/page.tsx';
let pContent = fs.readFileSync(appPage, 'utf8');

// I'll ensure the nav bar styles in page.tsx are exactly right
// Active tab button: border-b-2 border-[#134074] text-[#134074] font-semibold bg-white rounded-t-md
// But wait, the aside has nav, but the tabs inside the component also have navs.
// In page.tsx, the tabs are on the left sidebar:
// <button onClick={() => setActiveTab('lessee')} className="w-full text-left px-4 py-2.5 text-sm font-semibold rounded-md transition-all duration-150 bg-[#134074] text-white border-l-4 border-sky-400">
// So those are the sidebar buttons, not the "Tab navigation bar". The Tab navigation bar is actually INSIDE the components (e.g. Liability Amortization Schedule, ROU Asset Schedule).
// Ah! In LesseeCalculator.tsx:
// <div className="flex border-b border-slate-200 px-2 bg-slate-50">
//   <button ... active? 'text-[#0B2545] border-b-2 border-[#0B2545]' : 'text-slate-500 hover:text-slate-700'

fs.writeFileSync(appPage, pContent, 'utf8');
console.log('Done');
