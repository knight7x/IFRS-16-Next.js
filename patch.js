const fs = require('fs');
let code = fs.readFileSync('lib/ifrs16Math.ts', 'utf8');

const target = `
      const r = (implicitRate / 100) / f;
      const pvAnnuityFactor = (1 - Math.pow(1 + r, -n)) / r;
      let PV_payments;
      if (isAdvance) {
          PV_payments = PMT * pvAnnuityFactor * (1 + r) + GRV * Math.pow(1 + r, -n);
      } else {
          PV_payments = PMT * pvAnnuityFactor + GRV * Math.pow(1 + r, -n);
      }

      const PV_urv = URV * Math.pow(1 + r, -n);
      const NetInvestment = PV_payments + PV_urv;
      const GrossInvestment = (PMT * n) + GRV + URV;
      const UnearnedFinanceIncome = GrossInvestment - NetInvestment;

      const fvLand = inputs.fvLand;
      const fvBuilding = inputs.fvBuilding;
      let landSplit = null;
      if (fvLand > 0 && fvBuilding > 0) {
          const totalFv = fvLand + fvBuilding;
          const landProp = fvLand / totalFv;
          const bldgProp = fvBuilding / totalFv;
          landSplit = {
              landProp: landProp,
              bldgProp: bldgProp,
              landNetInv: NetInvestment * landProp,
              bldgNetInv: NetInvestment * bldgProp,
              landPmt: PMT * landProp,
              bldgPmt: PMT * bldgProp
          };
      }

      let Revenue = 0;
      let CostOfSales = 0;
      let SellingProfit = 0;

      if (lessorType === 'dealer') {
          let r_mkt = r;
          if (marketRate && !isNaN(marketRate) && marketRate > 0) {
              r_mkt = (marketRate / 100) / f;
          }
          const mktAnnuityFactor = (1 - Math.pow(1 + r_mkt, -n)) / r_mkt;
          let PV_pmts_mkt = isAdvance ? (PMT * mktAnnuityFactor * (1 + r_mkt) + GRV * Math.pow(1 + r_mkt, -n)) : (PMT * mktAnnuityFactor + GRV * Math.pow(1 + r_mkt, -n));
          Revenue = Math.min(fairValue, PV_pmts_mkt);
          const PV_urv_mkt = URV * Math.pow(1 + r_mkt, -n);
          CostOfSales = costOfAsset - PV_urv_mkt;
          SellingProfit = Revenue - CostOfSales;
      }
`;

const replacement = `
      const effectiveRate = (lessorType === 'dealer' && marketRate && marketRate > implicitRate) 
          ? marketRate : implicitRate;
      const r = (effectiveRate / 100) / f;
      
      const pvAnnuityFactor = (1 - Math.pow(1 + r, -n)) / r;
      let PV_payments;
      if (isAdvance) {
          PV_payments = PMT * pvAnnuityFactor * (1 + r) + GRV * Math.pow(1 + r, -n);
      } else {
          PV_payments = PMT * pvAnnuityFactor + GRV * Math.pow(1 + r, -n);
      }

      const PV_urv = URV * Math.pow(1 + r, -n);
      const NetInvestment = PV_payments + PV_urv;
      const GrossInvestment = (PMT * n) + GRV + URV;
      const UnearnedFinanceIncome = GrossInvestment - NetInvestment;

      const fvLand = inputs.fvLand;
      const fvBuilding = inputs.fvBuilding;
      let landSplit = null;
      if (fvLand > 0 && fvBuilding > 0) {
          const totalFv = fvLand + fvBuilding;
          const landProp = fvLand / totalFv;
          const bldgProp = fvBuilding / totalFv;
          landSplit = {
              landProp: landProp,
              bldgProp: bldgProp,
              landNetInv: NetInvestment * landProp,
              bldgNetInv: NetInvestment * bldgProp,
              landPmt: PMT * landProp,
              bldgPmt: PMT * bldgProp
          };
      }

      let Revenue = 0;
      let CostOfSales = 0;
      let SellingProfit = 0;

      if (lessorType === 'dealer') {
          Revenue = PV_payments; // which is NIL - pvURV
          CostOfSales = costOfAsset - PV_urv;
          SellingProfit = Revenue - CostOfSales;
      }
`;

if (code.includes(target.trim())) {
    fs.writeFileSync('lib/ifrs16Math.ts', code.replace(target.trim(), replacement.trim()));
    console.log("Patched successfully!");
} else {
    console.log("Could not find target string.");
}
