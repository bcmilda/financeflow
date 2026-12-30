// FinanceFlow · smoke test · v13.10 (S31) · čas na přečtení dlouhé účtenky
//  Milan: „zjisti, proč se nenačetla účtenka“ – 3 fotky, „Analýza trvala déle než 60 sekund“
const fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const rc=fs.readFileSync(najdi('receipts.js','../js/receipts.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
console.log('── ⏱️ timeout analýzy účtenky ──');
const limit=n=>Math.min(240000, 90000 + 45000 * (n - 1));
t('vzorec v kódu',/const limitMs = Math\.min\(240000, 90000 \+ 45000 \* \(n - 1\)\);/.test(rc)&&/setTimeout\(\(\) => ctrl\.abort\(\), limitMs\)/.test(rc));
t('1 fotka 90 s, 3 fotky 180 s, 6 fotek strop 240 s',limit(1)===90000&&limit(3)===180000&&limit(6)===240000);
t('chybová hláška ukazuje skutečný limit (ne pevných 60 s)',/Analýza trvala déle než \$\{Math\.round\(limitMs \/ 1000\)\} sekund/.test(rc)&&!/Analýza trvala déle než 60 sekund/.test(rc));
t('samostatná fotka (druhá cesta) 90 s',/setTimeout\(\(\) => ctrl\.abort\(\), 90000\)/.test(rc)&&/Analýza trvala déle než 90 sekund/.test(rc));
t('čekací okno: odhad 3 fotek „1–2 min“',/n === 2 \? '30–80 s' : '1–2 min'/.test(rc));
t('žádný jiný 60s limit u účtenek nezůstal',!/ctrl\.abort\(\), 60000\)/.test(rc));
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
