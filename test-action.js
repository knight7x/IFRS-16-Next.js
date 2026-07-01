require('dotenv').config({ path: '.env.local' });
const { saveCalculation } = require('./.next/server/app/actions.js');
console.log(saveCalculation);
