// FinanceFlow · smoke test · v12.84 · 🥗 Výživa fáze 2 – „Co je v tomhle nákupu“ v editoru účtenky
//  cesta: 🧾 Analýza účtenek → 🗂 Historie → ✎ účtenka (pod Celkem, sbalené)
//  + jen jídlo a pití (COICOP 01 + 02.1) se počítá do útraty za jídlo
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const app=R('app.js','../js/app.js');
const cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);return app.slice(i,j);};
const S={categories:[],receipts:[],uiCfg:{},curMonth:9,curYear:2026};
const ctx={console,S,getData:()=>S,localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:()=>null,querySelectorAll:()=>[],createElement:()=>({style:{}}),body:{appendChild(){}},head:{appendChild(){}}},
  fetch:async()=>({ok:true,json:async()=>null}),navigator:{},setTimeout,URL,
  CZ_M:['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec']};
ctx.window=ctx; vm.createContext(ctx);
vm.runInContext(R('helpers.js','../js/helpers.js'),ctx);
vm.runInContext(R('taxonomie.js','../js/taxonomie.js'),ctx);
ctx.taxNastav(JSON.parse(R('taxonomie.json','../data/taxonomie.json')));
vm.runInContext('var _isLocalMode=false;'+cut('let _catMappingsCache = null;','// Načti mappings po přihlášení'),ctx);
vm.runInContext(R('receipts.js','../js/receipts.js'),ctx);
vm.runInContext(R('ean-sken.js','../js/ean-sken.js'),ctx);
vm.runInContext(R('chytre.js','../js/chytre.js'),ctx);
vm.runInContext(R('vyziva.js','../js/vyziva.js'),ctx);
ctx.cenyKodPolozky=n=>/rohl|jogurt|cokol|voda|ryze|mleko|mléko|kure/i.test(n)?'01.1':'05.6.1';
ctx.ffDnes=()=>'2026-11-26';
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,400))}};

const JOG='8590000000011',COK='8590000000022',KUR='8590000000033';
vm.runInContext(`
  _eanProdukty['${JOG}']={stav:'nalezeno',nazev:'Jogurt jahoda',mnozstvi:{hodnota:150,jednotka:'g'},nutrice:{kcal:100,tuky:3,nasycene:2,cukry:12,sul:0.1,bilkoviny:4,vlaknina:0}};
  _eanProdukty['${COK}']={stav:'nalezeno',nazev:'Čokoláda mléčná',mnozstvi:{hodnota:100,jednotka:'g'},nutrice:{kcal:530,tuky:30,nasycene:18,cukry:55,sul:0.2,bilkoviny:7,vlaknina:2}};
  _eanProdukty['${KUR}']={stav:'nalezeno',nazev:'Kuřecí prsa',mnozstvi:{hodnota:500,jednotka:'g'},nutrice:{kcal:110,tuky:1.5,nasycene:0.5,cukry:0,sul:0.2,bilkoviny:23,vlaknina:0}};`,ctx);
const produkt=e=>ctx.eanProduktZCache(e);
const skupinaTest=it=>/jogurt/i.test(it.name)?'mlecne':/čokol|cokol/i.test(it.name)?'sladke':/kuř|kur/i.test(it.name)?'maso':'ostatni';
const dep={produkt,kartaLok:()=>null,bezZivin:()=>false,nutri:()=>null,skupina:skupinaTest};
const U1={store:'Kaufland Česká republika v.o.s.',date:'2026-10-05',total:200,items:[
  {name:'Jogurt jah. 150g',qty:4,price:15,lineTotal:60,ean:JOG},       // 600 g → 600 kcal, cukr 72 g
  {name:'Čokol. mléčná 100g',qty:1,price:40,lineTotal:40,ean:COK},     // 530 kcal, cukr 55 g
  {name:'Rohlík 43g',qty:8,price:3,lineTotal:24}]};                    // jídlo bez živin → snižuje pokrytí
const U2={store:'Penny Market',date:'2026-10-20',total:150,items:[{name:'Kuřecí prsa 500g',qty:1,price:150,lineTotal:150,ean:KUR}]};   // 550 kcal
const U0={store:'Lidl',date:'2026-09-28',total:99,items:[{name:'Čokol. mléčná 100g',qty:2,price:40,lineTotal:80,ean:COK}]};   // jiný měsíc
const RC=[U1,U2,U0];


const DRO={name:'Kosm. ubrousky',qty:1,price:30,lineTotal:30};   // drogerie (05.6.1) – mimo jídlo
const U=Object.assign({},U1,{items:[...U1.items,DRO]});

console.log('── výpočet jedné účtenky ──');
const A=ctx.vyzivaUctenkaData(U,dep);
t('energie účtenky: jogurty 600 + čokoláda 530 = 1 130 kcal',Math.round(A.d.sum.kcal)===1130,A.d.sum.kcal);
t('stejný výpočet jako měsíc: účtenka = její řádek v Nákupech měsíce',Math.round(A.d.sum.kcal)===Math.round(ctx.vyzivaData([U1],9,2026,dep).nakupy[0].sum.kcal));
t('≈ dny pro dospělého: 1 130 / 2 000 = 0,57',Math.abs(A.dni-1130/2000)<1e-9);
t('cukr 127 g = 1,41 dne doporučené dávky (90 g)',Math.abs(A.cukrDni-(72+55)/90)<1e-9,A.cukrDni);
t('sůl proti 6 g denně',Math.abs(A.sulDni-(0.6+0.2)/6)<1e-9,A.sulDni);
t('nejvíc cukru: jogurty (72 g) před čokoládou (55 g)',/Jogurt/i.test(A.top.cukry.nazev)&&Math.round(A.top.cukry.g)===72,A.top);
t('nejvíc tuku: čokoláda (30 g)',/Čokol/i.test(A.top.tuky.nazev)&&Math.round(A.top.tuky.g)===30,A.top);
t('pokrytí: drogerie se do útraty za jídlo NEpočítá (100 z 124 Kč → 81 %)',A.d.pokryti===81&&A.d.jidloPolozek===3,[A.d.pokryti,A.d.jidloPolozek]);
t('NEGATIVNÍ: rohlík bez živin pokrytí snižuje',A.d.pokrytoPolozek===2);
const bezData=ctx.vyzivaUctenkaData({store:'X',items:[{name:'Jogurt jah. 150g',qty:1,price:15,lineTotal:15,ean:JOG}]},dep);
t('účtenka bez data (nová po skenu) se počítá k dnešku',Math.round(bezData.d.sum.kcal)===150);

console.log('── jen jídlo a pití ──');
const kod=k=>{ctx.cenyKodPolozky=()=>k;return ctx.dnaJeJidlo({name:'x'},false);};
t('01 potraviny i 01.2 nealko jsou jídlo',kod('01.1.1')&&kod('01.2.1'));
t('02.1 alkohol je pití',kod('02.1.2'));
t('NEGATIVNÍ: tabák (02.2 / 02.3) ani drogerie (05.6, 12.1) jídlo nejsou',!kod('02.2.0')&&!kod('02.3.0.1')&&!kod('05.6.1')&&!kod('12.1.3')&&!kod(''));
ctx.cenyKodPolozky=n=>/rohl|jogurt|cokol|voda|ryze|mleko|mléko|kure/i.test(n)?'01.1':'05.6.1';

console.log('── zobrazení ──');
const H=ctx.vyzivaUctenkaHTML(A,false);
t('sbalené (<details> bez open) se souhrnem v hlavičce',/<details id="rp_vyz_det" style/.test(H)&&/1\s130 kcal · ≈ 0,6 dne/.test(H.replace(/ /g,' ')),H.slice(0,600));
t('rozbalené když bylo otevřené',/<details id="rp_vyz_det" open/.test(ctx.vyzivaUctenkaHTML(A,true)));
t('energie v kJ i kcal: 4 728 kJ / 1 130 kcal',/4\s728 kJ \/ 1\s130 kcal/.test(H.replace(/ /g,' ')));
t('všech 6 živin (tuky, nasycené, cukry, sůl, bílkoviny, vláknina)',['Tuky','Nasycené','Cukry','Sůl','Bílkoviny','Vláknina'].every(x=>H.includes('>'+x+'<')));
t('cukr i sůl proti doporučené dávce',/cukr = <b>1,4 dne<\/b> doporučené dávky \(90 g\)/.test(H)&&/sůl = <b>0,1 dne<\/b> doporučené dávky \(6 g\)/.test(H),H.match(/cukr = [^)]*\)/));
t('jen 3 „nejvíc“ řádky (cukr, sůl, tuk)',(H.match(/nejvíc (cukru|soli|tuku)/g)||[]).length===3);
t('pokrytí + vysvětlení, že drogerie se nepočítá',/Pokrytí <b[^>]*>81 %<\/b> útraty za jídlo a pití \(2 z 3 položek\)/.test(H)&&/Drogerie, domácnost a další nejídlo se nepočítá/.test(H));
t('NEGATIVNÍ: účtenka jen z drogerie → blok se vůbec neukáže',ctx.vyzivaUctenkaHTML(ctx.vyzivaUctenkaData({store:'DM',date:'2026-10-05',items:[DRO]},dep),false)==='');
const H0=ctx.vyzivaUctenkaHTML(ctx.vyzivaUctenkaData({store:'Pekárna',date:'2026-10-05',items:[{name:'Rohlík 43g',qty:5,price:3,lineTotal:15}]},dep),false);
t('jídlo bez živin → „živiny zatím neznám“ + co doplnit',/živiny zatím neznám/.test(H0)&&/Naskenuj kód 📷/.test(H0));
const slovo=ctx.vyzivaUctenkaHTML;
t('skloňování: 1 den, 2 dny, 5 dní, 1,5 dne',(()=>{const f=v=>{const h=ctx.vyzivaUctenkaHTML({d:{jidloPolozek:1,pokrytoPolozek:1,pokryti:100,sum:{kcal:v*2000,tuky:0,nasycene:0,cukry:0,sul:0,bilkoviny:0,vlaknina:0}},top:{},dni:v,cukrDni:0,sulDni:0},false);return (h.match(/≈ ([0-9,]+ \S+) <span/)||[])[1];};return f(1)==='1 den'&&f(2)==='2 dny'&&f(5)==='5 dní'&&f(1.5)==='1,5 dne';})());

console.log('── napojení v editoru ──');
const rcSrc=R('receipts.js','../js/receipts.js');
t('blok #rp_vyz hned pod Celkem v editoru',/id="rp_total_display"[\s\S]{0,2500}<div id="rp_vyz">/.test(rcSrc));
t('přepočítá se se součtem (rpUpdateTotal, s prodlevou při psaní)',/function rpUpdateTotal\(\)[\s\S]*?vyzivaUctenkaObnovPozdeji\(\)/.test(rcSrc));

console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
