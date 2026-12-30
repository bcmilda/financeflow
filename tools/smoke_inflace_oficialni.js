// Test karty „Tvoje inflace vs. oficiální" (S23, TODO-290). Spuštění: node tools/smoke_inflace_oficialni.js
const fs=require('fs');const IN=fs.readFileSync(process.argv[2]||'inflace.js','utf8');
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('❌',n));};
const cut=n=>{const a=IN.indexOf('function '+n+'(');let i=IN.indexOf('{',a),d=0;for(;i<IN.length;i++){if(IN[i]==='{')d++;else if(IN[i]==='}'){d--;if(!d)break;}}return IN.slice(a,i+1);};
eval(IN.slice(IN.indexOf('const _median'),IN.indexOf('\n',IN.indexOf('const _median'))).replace('const _median','global._median'));
global.INFL_SKOK_MAX=2.5;global._inflOtisk=o=>o.key+'|'+o.date+'|'+o.unitPrice;   // v12.49: podezřelé ceny
['_inflExtractUnit','_inflCompute','_inflCollect','_inflOznacPodezrele'].forEach(n=>eval(cut(n).replace('function '+n,'global.'+n+'=function')));
global.COICOP_GROUPS_DEF=[{id:1,name:'Potraviny a nealkoholické nápoje',icon:'🛒'},{id:4,name:'Bydlení, voda, energie, paliva',icon:'🏠'}];
global.normalizeStoreName=x=>x;
const rada=[];for(let k=12;k>=0;k--){const d=new Date(2026,7-k,1);rada.push({obd:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,inflace:2+k*0.1});}
global.S={cnbInflaceRada:rada,cnbInflaceOddily:{'01':{mira:4.1,nazev:'Potraviny'},'04':{mira:3.0,nazev:'Bydlení'}},categories:[{id:'j',name:'Jídlo',coicop:1},{id:'b',name:'Bydlení',coicop:4}]};
// osobní data: 6 položek, ceny před rokem a teď (+10 %), potraviny
const ts=s=>new Date(s).getTime();const obs=[];
['a','b','c','d','e','f'].forEach(k=>{obs.push({key:k,name:k,unit:'ks',ts:ts('2025-06-10'),date:'2025-06-10',unitPrice:100,spend:100,oddil:1,store:'X'});obs.push({key:k,name:k,unit:'ks',ts:ts('2026-08-10'),date:'2026-08-10',unitPrice:110,spend:110,oddil:1,store:'X'});});
// _inflCompute k datu
const dnes=_inflCompute(obs,ts('2026-08-31'));
T('osobní inflace k datu (+10 %)',Math.round(dnes.yoy)===10&&dnes.yoyCount===6);
T('k dřívějšímu datu nevidí budoucí nákupy',_inflCompute(obs,ts('2025-12-31')).yoyCount===0);
T('bez data se chová jako dřív (zpětná kompatibilita)',typeof _inflCompute(obs).yoy==='number');
// v13.29: karta „Tvoje inflace vs. oficiální“ zanikla (jedna karta 📈, testuje ji smoke_v1329.js)
// oddíl z kategorie položky
S.receipts=[{store:'X',date:'2026-08-10',total:10,category:'Bydlení',items:[{name:'Jogurt',price:10,qty:1,itemCatId:'j'},{name:'Žárovka',price:50,qty:1}]}];
const col=_inflCollect();
T('_inflCollect: oddíl z kategorie položky (1) a fallback z účtenky (4)',col.obs.find(o=>/jogurt/i.test(o.name)).oddil===1&&col.obs.find(o=>/žárovka/i.test(o.name)).oddil===4);
console.log(`Inflace vs. oficiální: ${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
