// FinanceFlow · smoke test · v12.87 · výrobek s kódem bez tabulky živin → NutriDatabáze (vejce),
//  váha vajec podle třídy a kusů, káva a čaj automaticky 🚫 bez živin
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
vm.runInContext(R('nutri.js','../js/nutri.js'),ctx);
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




ctx.rpMapaNavrh=(n,D,e)=>{const x=ctx.taxNavrh(n||'');return x?{tax:x.info}:null;};
ctx.nutriTaxPolozky=it=>{const m=ctx.rpMapaNavrh(it.name||'');return m&&m.tax?m.tax.id:null;};
vm.runInContext('nutriTaxPolozky=this.nutriTaxPolozky;',ctx);
vm.runInContext(`_nutriMapa={'vejce':'0700','kava':'0800','rohlik':'0400'};_nutriHodnoty={'0700':{n:'Vejce slepičí',kcal:140,bilkoviny:12.5,tuky:10,e:0.88},'0800':{n:'Káva zrnková',kcal:350},'0400':{n:'Rohlík',kcal:290}};_nutriUpr={};`,ctx);
const EGG='8594000000017',KAVA='8594000000024',SYR='8594000000031';
vm.runInContext(`_eanProdukty['${EGG}']={stav:'nalezeno',nazev:'Vejce M 10 ks'};
  _eanProdukty['${KAVA}']={stav:'nalezeno',nazev:'Káva zrnková',nutrice:{kcal:5,tuky:0,cukry:0}};
  _eanProdukty['${SYR}']={stav:'nalezeno',nazev:'Eidam 30%',nutrice:{kcal:260,tuky:16,bilkoviny:28}};`,ctx);
const P=e=>ctx.eanProduktZCache(e);
const bz=it=>ctx.mapaBezZivin(it.ean?{ean:it.ean,nazev:it.name}:{klic:it.name,nazev:it.name});
const nu=it=>ctx.nutriProPolozku(it);

console.log('── výrobek s kódem bez tabulky → NutriDatabáze ──');
const vej={name:'VEJCE M 10KS',ean:EGG,qty:1,price:59,lineTotal:59};
t('vejce s kódem bez živin na kartě → obecná hodnota z NutriDatabáze',(nu(vej)||{}).kcal===140&&ctx.nutriKodBezTabulky(EGG));
t('NEGATIVNÍ: výrobek s tabulkou (Open Food Facts) NutriDatabázi nebere',nu({name:'Eidam 30%',ean:SYR})===null&&!ctx.nutriKodBezTabulky(SYR));
t('NEGATIVNÍ: kód obchodu 2… / bez kódu dál jako dřív (nebalené)',(nu({name:'Rohlík'})||{}).kcal===290);
vm.runInContext(`_nutriMapa['banan']='0500';_nutriHodnoty['0500']={n:'Banán',kcal:95};_eanProdukty['8594000000048']={stav:'nalezeno',nazev:'Banánové chipsy'};`,ctx);
t('NEGATIVNÍ: zpracovaný výrobek bez tabulky (banánové chipsy) obecnou hodnotu nedostane',nu({name:'Banány chips',ean:'8594000000048'})===null);
t('NEGATIVNÍ: karta ještě nenačtená → nic (nehádá se)',nu({name:'VEJCE M 10KS',ean:'8594000000099'})===null);
const Z=ctx.dnaZivinyData([{store:'Albert',date:'2026-10-03',items:[vej]}],9,2026,P,()=>null,bz,nu);
t('vejce se započítají: 10 × 58 g × jedlý podíl 88 % × 140 kcal = 715 kcal',Math.round(Z.sum.kcal)===715&&Z.pokryti===100,[Z.sum.kcal,Z.pokryti]);
t('a přiznají obvyklou váhu („vejce 10 × 58 g (M)“)',JSON.stringify(Z.obvykla)==='["vejce 10 × 58 g (M)"]',Z.obvykla);
const rc=R('receipts.js','../js/receipts.js');
t('karta výrobku: 🥕 NutriDatabáze i u kódu bez tabulky',/nutriBezKodu\(z\.ean\) \|\| \(typeof nutriKodBezTabulky === 'function' && nutriKodBezTabulky\(z\.ean, z\.tax\)\)/.test(rc));

console.log('── váha vajec ──');
const vv=(name,price,qty)=>ctx.obvyklaVaha({name,price,qty:qty||1,lineTotal:price*(qty||1)});
t('„VEJCE SLEPIČÍ L 6 KS“ → 6 × 68 = 408 g',vv('VEJCE SLEPIČÍ L 6 KS',45).g===408);
t('„VEJCE XL 10x“ → 780 g',vv('VEJCE XL 10x',79).g===780);
t('„VEJCE S 30KS“ → 30 × 48 = 1 440 g',vv('VEJCE S 30KS',129).g===1440);
t('bez počtu, 59 Kč → plato 10 ks M',vv('VEJCE M',59).g===580);
t('NEGATIVNÍ: bez počtu za 5 Kč → 1 vejce (kus)',vv('VEJCE',5).g===58);
t('2 plata na účtence (qty 2) → 2 × 580 g',ctx.dnaMnozstvi({name:'VEJCE M 10KS',qty:2,price:59,lineTotal:118})===1160);
t('NEGATIVNÍ: gramáž na obalu má přednost (Vejce 600g)',ctx.dnaMnozstviInfo({name:'Vejce 600g',qty:1}).zdroj!=='obvykla');

console.log('── káva a čaj automaticky bez živin ──');
const kava={name:'Káva zrnková 1kg',ean:KAVA,qty:1,price:399,lineTotal:399};
t('káva → „auto“ bez živin',bz(kava)==='auto'&&bz({name:'Čaj zelený'})==='auto');
const Zk=ctx.dnaZivinyData([{store:'Lidl',date:'2026-10-03',items:[kava,{name:'Čaj zelený 20x1,5g',qty:1,price:30,lineTotal:30}]}],9,2026,P,()=>null,bz,nu);
t('káva ani čaj nesnižují pokrytí a nepočítají se (i když Open Food Facts hodnoty zná)',Zk.jidloPolozek===0&&Zk.sum.kcal===0,[Zk.jidloPolozek,Zk.sum.kcal]);
ctx.S.uiCfg.karty={['e'+KAVA]:{bezZivin:0}};
t('uživatel automatiku zrušil (bezZivin 0) → káva se počítá z karty',bz(kava)===false&&Math.round(ctx.dnaZivinyData([{store:'Lidl',date:'2026-10-03',items:[kava]}],9,2026,P,()=>null,bz,nu).sum.kcal)===50);
ctx.S.uiCfg.karty={};
t('NEGATIVNÍ: ledový čaj (limonády) ani vejce automaticky bez živin nejsou',!bz({name:'Ledový čaj citron'})&&!bz(vej));
ctx.S.uiCfg.karty={['e'+SYR]:{bezZivin:1}};
t('NEGATIVNÍ: ruční 🚫 u výrobku s tabulkou platí jako dřív (tabulka vyhrává)',ctx.dnaZivinyData([{store:'X',date:'2026-10-03',items:[{name:'Eidam 30% 100g',ean:SYR,qty:1,price:30,lineTotal:30}]}],9,2026,P,()=>null,bz,nu).sum.kcal>0);
ctx.S.uiCfg.karty={};
t('vypnutí automatiky se uloží jako 0 (ne smazáním)',/mapaKartaLokUloz\(z, \{ bezZivin: nove \? 1 : \(mapaBezZivinAuto\(z\) \? 0 : null\) \}\)/.test(rc));

console.log('── obnova starších karet ──');
const es=R('ean-sken.js','../js/ean-sken.js');
t('karta kv < 3 se při otevření jednou obnoví přes worker',/const _stara = p && p\.stav === 'nalezeno' && !\(p\.kv >= 3\)/.test(es)&&/if \(p && \(\(p\.kdy && Date\.now\(\) - p\.kdy > 90 \* 86400000\) \|\| _stara\)\) \{\s*eanDotaz\(\{ ean \}\)/.test(es));
console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
