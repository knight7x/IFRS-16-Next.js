const fs = require('fs');

const components = ['components/LesseeCalculator.tsx', 'components/LessorCalculator.tsx', 'components/SaleAndLeaseback.tsx'];

components.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Replace r.something ?? r.something2 with (r.something ?? r.something2 ?? 0)
    // Actually, moneyCell(r.something) when r.something could be undefined needs ?? 0
    content = content.replace(/moneyCell\((r\.openingBalance \?\? r\.opening)\)/g, 'moneyCell($1 ?? 0)');
    content = content.replace(/moneyCell\((r\.closingBalance \?\? r\.closing)\)/g, 'moneyCell($1 ?? 0)');
    
    // Replace all other undefined possibilities:
    content = content.replace(/moneyCell\(r\.interest\)/g, 'moneyCell(r.interest ?? 0)');
    content = content.replace(/moneyCell\(r\.payment\)/g, 'moneyCell(r.payment ?? 0)');
    content = content.replace(/moneyCell\(r\.opening\)/g, 'moneyCell(r.opening ?? 0)');
    content = content.replace(/moneyCell\(r\.closing\)/g, 'moneyCell(r.closing ?? 0)');
    content = content.replace(/moneyCell\(r\.depreciation\)/g, 'moneyCell(r.depreciation ?? 0)');
    content = content.replace(/moneyCell\(r\.income\)/g, 'moneyCell(r.income ?? 0)');
    content = content.replace(/moneyCell\(r\.cash\)/g, 'moneyCell(r.cash ?? 0)');
    content = content.replace(/moneyCell\(r\.netChange\)/g, 'moneyCell(r.netChange ?? 0)');
    content = content.replace(/moneyCell\(r\.principal\)/g, 'moneyCell(r.principal ?? 0)');
    content = content.replace(/moneyCell\(entry\.debit\)/g, 'moneyCell(entry.debit ?? 0)');
    content = content.replace(/moneyCell\(entry\.credit\)/g, 'moneyCell(entry.credit ?? 0)');
    
    fs.writeFileSync(file, content, 'utf8');
});

console.log('Done');
