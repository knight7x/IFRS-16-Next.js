const fs = require('fs');
const components = ['components/LesseeCalculator.tsx', 'components/LessorCalculator.tsx', 'components/SaleAndLeaseback.tsx'];

components.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Currently it has:
    // <nav className="flex bg-white border-b border-slate-200/80 shadow-sm px-6">
    //   <button ...>
    //   <button ...>
    // </div>
    // I need to change that </div> to </nav>

    content = content.replace(/(<nav className="flex bg-white border-b border-slate-200\/80 shadow-sm px-6">[\s\S]*?)<\/div>/, '$1</nav>');
    
    fs.writeFileSync(file, content, 'utf8');
});
console.log('Done');
