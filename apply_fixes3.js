const fs = require('fs');
const components = ['components/LesseeCalculator.tsx', 'components/LessorCalculator.tsx', 'components/SaleAndLeaseback.tsx'];

components.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Replace container
    content = content.replace(/<div className="flex border-b border-slate-200 px-2 bg-slate-50">/g, 
        '<nav className="flex bg-white border-b border-slate-200/80 shadow-sm px-6">');
    
    // Replace inactive class
    content = content.replace(/text-slate-500 hover:text-slate-700/g, 
        'text-slate-500 hover:text-[#134074] hover:bg-slate-50 rounded-t-md transition-all duration-200');

    // Replace active class
    content = content.replace(/text-\[#0B2545\] border-b-2 border-\[#0B2545\]/g, 
        'border-b-2 border-[#134074] text-[#134074] font-semibold bg-white rounded-t-md');

    // Also the other nav (if any)
    content = content.replace(/<nav className="flex space-x-4 mb-6 bg-white border-b border-slate-200\/80 shadow-sm px-6">/g, 
        '<nav className="flex space-x-4 mb-6 bg-white border-b border-slate-200/80 shadow-sm px-6">');

    fs.writeFileSync(file, content, 'utf8');
});

console.log('Done');
