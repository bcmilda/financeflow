// FinanceFlow · smoke test · v12.76 · Predikce: jednorázovky, pevné platby a sezónnost
//  Milan: „kominík přijde 1× za rok, 9 měsíců nic, pak částka a další měsíc částka + sezónnost – proč to nebere
//          předchozí měsíce roku? Podobně zálohy za energie, předplatné YouTube a tarify.“
//  Negativní kontrola: stejná data na v12.75 (git HEAD~1 nebo vložený starý kód) dají nafouknutá čísla.
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i))}};
const vyber=(src,n)=>{const i=src.indexOf('function '+n+'(');if(i<0)return '';let d=0,k=src.indexOf('{',i);for(;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)break;}}return src.slice(i,k+1);};
const H=fs.readFileSync(path.join(__dirname,'../js/helpers.js'),'utf8');
const SEASON=Array.from({length:12},(_,m)=>({mult:m===11?1.35:m===10?1.12:1}));
const ctx=src=>{const c={S:{curMonth:10,curYear:2026},Math,Object,Array,Set,Number,String,isFinite,WeakMap,window:{_transferCatIds:new Set()},isTransferTx:()=>false,txCZK:x=>x.amount,SEASON,ffDnes:()=>'2026-11-25',
  getCat:(id,cats)=>(cats||[]).find(x=>x.id===id)||{},getActual:()=>0};vm.createContext(c);vm.runInContext(vyber(src,'getHistAvg')+'\n'+vyber(src,'predictCat'),c);return c;};
const c=ctx(H);
const tx=(cat,sub,kc,d)=>({type:'expense',catId:cat,subcat:sub||undefined,amount:kc,date:d});
const T=[];
for(let m=1;m<=10;m++){ const mm=String(m).padStart(2,'0');
  T.push(tx('byd','Nájem',12000,`2026-${mm}-01`));
  T.push(tx('byd','Energie – záloha',2000,`2026-${mm}-15`));
  T.push(tx('pre','YouTube',m>=10?279:239,`2026-${mm}-05`));        // v říjnu zdražení
  T.push(tx('jid',null,[5200,4800,6100,5500,4900,6300,5800,5100,6000,5300][m-1],`2026-${mm}-20`));
}
T.push(tx('byd','Kominík',1500,'2026-10-12'));
T.push(tx('jid',null,700,'2026-11-03'));                                // běžící listopad se nepočítá
const D={categories:[{id:'byd',name:'Bydlení'},{id:'pre',name:'Předplatné'},{id:'jid',name:'Jídlo'}],birthdays:[],transactions:T};

console.log('── jednorázovka (kominík) ──');
const k11=c.predictCat('byd','Kominík',10,2026,D), k12=c.predictCat('byd','Kominík',11,2026,D);
t('kominík 1× v říjnu, sleduješ od ledna → listopad 150 Kč (1 500 / 10 měsíců), ne 1 680',k11===150,k11);
t('prosinec stejně 150 Kč – jednorázovka nedostane sezónnost',k12===150,k12);
t('info: druh „občasná“, bez sezónnosti',(i=>i.druh==='obcasna'&&!i.sezona)(c.getHistAvg('byd','Kominík',10,2026,D,'expense',{_info:true})));

console.log('── pevné platby ──');
const n12=c.predictCat('byd','Nájem',11,2026,D), e12=c.predictCat('byd','Energie – záloha',11,2026,D), y12=c.predictCat('pre','YouTube',11,2026,D);
t('nájem 12 000 v prosinci = 12 000 (ne × 1,35)',n12===12000,n12);
t('záloha na energie 2 000 v prosinci = 2 000',e12===2000,e12);
t('YouTube po zdražení: poslední částka 279 Kč, bez sezónnosti (dřív průměr 243 × 1,35 = 328)',y12===279,y12);
t('Předplatné jako kategorie (bez podkategorií mimo YouTube) = 279',c.predictCat('pre',null,11,2026,D)===279,c.predictCat('pre',null,11,2026,D));

console.log('── kategorie = součet podkategorií ──');
const b12=c.predictCat('byd',null,11,2026,D);
t('Bydlení v prosinci = nájem 12 000 + záloha 2 000 + kominík 150 = 14 150 (sezónnost na pevné platby nejde)',b12===14150,b12);

console.log('── proměnlivý výdaj dál se sezónností ──');
const j=c.predictCat('jid',null,11,2026,D), avg=[5200,4800,6100,5500,4900,6300,5800,5100,6000,5300].reduce((a,b)=>a+b,0)/10;
t('jídlo (každý měsíc jiná částka) v prosinci = průměr × 1,35',j===Math.round(avg*1.35),[j,Math.round(avg*1.35)]);

t('_bezSezony: jídlo bez přirážky = průměr (tabulka podle toho ukáže „+35 % sez.“ jen tam, kde přirážka je)',c.predictCat('jid',null,11,2026,D,undefined,{_bezSezony:true})===Math.round(avg)&&c.predictCat('byd',null,11,2026,D,undefined,{_bezSezony:true})===b12);
const TR=fs.readFileSync(path.join(__dirname,'../js/transactions.js'),'utf8');
t('tabulka Predikce: štítek sezónnosti jen když ji predikce obsahuje + vysvětlivka pevných a občasných plateb',/pred!==predictCat\(cat\.id,null,m,y,D,_predMode,\{_bezSezony:true\}\)/.test(TR)&&/Pevné platby \(nájem, zálohy, předplatné, tarif/.test(TR));

console.log('── negativní kontrola: kód před opravou ──');
let stary=null; try{ stary=cp.execSync('git show 67a4175:js/helpers.js',{cwd:path.join(__dirname,'..'),encoding:'utf8',stdio:['ignore','pipe','ignore']}); }catch(e){}
if(stary){ const s=ctx(stary);
  t('NEGATIVNÍ: starý kód dal kominíkovi v listopadu celou částku × sezónnost',s.predictCat('byd','Kominík',10,2026,D)===1680,s.predictCat('byd','Kominík',10,2026,D));
  t('NEGATIVNÍ: starý kód nafoukl Bydlení v prosinci o 35 %',s.predictCat('byd',null,11,2026,D)>18000,s.predictCat('byd',null,11,2026,D)); }
else console.log('  (bez gitu – negativní kontrola přeskočena)');
console.log(`\n${ok} OK, ${bad} chyb`); if(bad) process.exitCode=1;
