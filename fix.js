const fs = require('fs');
let content = fs.readFileSync('lib/ifrs16Math.ts', 'utf8');

// I'll replace using regex to ignore spacing differences
content = content.replace(/const depRows: ROURow\[\] = \[\];[\s\S]*?assetBal = clAsset;\s*}/, `const depRows: ROURow[] = [];
      let assetBal = initialAssetCarrying;
      const depSchedulePeriods = Math.max(totalUsefulLifePeriods, totalLeaseTermPeriods);
      
      let remainingAssetBal = assetCost;
      let remainingIdcBal = idc;

      for (let i = 1; i <= depSchedulePeriods; i++) {
          const dateStr = isAdvance ? getClampedDate(commDateStr, (i - 1) * stepMonths) : addDays(getClampedDate(commDateStr, i * stepMonths), -1);
          
          let assetDepCharge = 0;
          if (i <= totalUsefulLifePeriods) {
              assetDepCharge = (i === totalUsefulLifePeriods) ? Math.max(0, remainingAssetBal - residualValue) : periodicAssetDepreciation;
              remainingAssetBal -= assetDepCharge;
          }
          
          let idcAmortCharge = 0;
          if (i <= totalLeaseTermPeriods) {
              idcAmortCharge = (i === totalLeaseTermPeriods) ? remainingIdcBal : periodicIdcAmortization;
              remainingIdcBal -= idcAmortCharge;
          }
          
          const depCharge = assetDepCharge + idcAmortCharge;
          if (depCharge === 0) continue;
          
          const clAsset = assetBal - depCharge;
          depRows.push({
               period: i,
               date: dateStr,
               opening: assetBal,
               depreciation: depCharge,
               closing: clAsset
           });
          assetBal = clAsset;
      }`);
fs.writeFileSync('lib/ifrs16Math.ts', content);
