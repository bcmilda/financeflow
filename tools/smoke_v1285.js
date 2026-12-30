// FinanceFlow · smoke test · v12.85 · 🥗 Výživa fáze 3 – kJ + kcal, 🥕 u nebalených, obvyklá váha kusu,
//  kotva stránky při změně měsíce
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



console.log('── kJ + kcal ──');
t('ffEnergie: 351 kcal → „1 469 kJ / 351 kcal“',ctx.ffEnergie(351).replace(/ /g,' ')==='1 469 kJ / 351 kcal',ctx.ffEnergie(351));
t('kJ z obalu (OFF) má přednost před dopočtem',ctx.ffEnergie(351,1470).replace(/ /g,' ')==='1 470 kJ / 351 kcal');
t('NEGATIVNÍ: bez energie nic',ctx.ffEnergie(null)==='');
const kart=ctx.eanNutriceHTML({kcal:530,kj:2218,tuky:30,cukry:55});
t('karta výrobku / skener: Energie „2 218 kJ / 530 kcal“',/2\s218 kJ \/ 530 kcal/.test(kart.replace(/ /g,' ')),kart.slice(0,400));
const V=ctx.vyzivaData([U1,U2],9,2026,dep);
const zh=ctx.dnaZivinyHTML(V.d,9,2026,'🥗 Živiny měsíce').replace(/ /g,' ');
t('Živiny měsíce: energie i v kJ (1 680 kcal → 7 029 kJ)',/>1 680<div[^>]*>7 029 kJ<\/div>/.test(zh),zh.match(/Energie[\s\S]{0,400}/));
t('NEGATIVNÍ: u gramů (tuky) žádné kJ',!/g<\/span><\/td>\s*<td[^>]*>[0-9,\s]+<div[^>]*>[0-9\s]+ kJ/.test(zh.split('Tuky')[1]||''));

console.log('── 🥕 nebalené ──');
ctx.rpMapaNavrh=(n)=>{const x=ctx.taxNavrh(n);return x?{tax:x.info}:null;};
vm.runInContext(`_nutriMapa={'rohlik':'0400','banan':'0500','jogurt':'0600'};_nutriHodnoty={'0400':{n:'Rohlík',kcal:290,cukry:3},'0500':{n:'Banán',kcal:95,e:0.64},'0600':{n:'Jogurt',kcal:80}};_nutriUpr={};`,ctx);
ctx.nutriTaxPolozky=it=>{const m=ctx.rpMapaNavrh(it.name||'');return m&&m.tax?m.tax.id:null;};
vm.runInContext('nutriTaxPolozky=this.nutriTaxPolozky;',ctx);
t('rohlík bez kódu s NutriDatabází = nebalené',ctx.nutriNebalene({name:'Rohlík',qty:5,price:3}));
t('banány vážené (kg) = nebalené',ctx.nutriNebalene({name:'Banán',qty:1.24,price:30}));
t('NEGATIVNÍ: jogurt bez kódu není nebalený (balené zboží → 📷)',!ctx.nutriNebalene({name:'Jogurt bílý',qty:1}));
t('NEGATIVNÍ: s kódem nikdy 🥕',!ctx.nutriNebalene({name:'Rohlík',ean:'8590000000099'}));
t('ikona: ✅ kód, 🥕 nebalené, 📷 ostatní',ctx.rpKodIkona({name:'X',ean:'859'}).ikona==='✅'&&ctx.rpKodIkona({name:'Rohlík'}).ikona==='🥕'&&ctx.rpKodIkona({name:'Jogurt bílý'}).ikona==='📷');
t('🥕 i dál otevře focení kódu (kdyby to bylo balené)',/<button id="rp_kod_\$\{i\}" onclick="eanSkenuj\(\$\{i\}\$\{k\.dalsi \? ',true' : ''\}\)"/.test(R('receipts.js','../js/receipts.js')));

console.log('── obvyklá váha kusu ──');
const rh={name:'ROHLÍK',qty:10,price:3.5};
const mi=ctx.dnaMnozstviInfo(rh);
t('10 × rohlík bez gramáže → 10 × 43 g, zdroj „obvyklá“',mi&&mi.g===430&&mi.zdroj==='obvykla'&&mi.nazev==='rohlík',mi);
t('gramáž v názvu má přednost (Rohlík 50g → 50 g)',ctx.dnaMnozstviInfo({name:'Rohlík 50g',qty:1}).g===50&&ctx.dnaMnozstviInfo({name:'Rohlík 50g',qty:1}).zdroj!=='obvykla');
t('ruční balení má přednost',ctx.dnaMnozstvi({name:'ROHLÍK',qty:2,baleni:{m:45,j:'g'},baleniZdroj:'rucne'})===90);
t('vážené (kg) se neodhaduje kusem',ctx.dnaMnozstviInfo({name:'Banán',qty:1.24}).zdroj==='vazene');
t('NEGATIVNÍ: neznámá položka bez gramáže dál nic (nedopočítává se)',ctx.dnaMnozstvi({name:'Paštika domácí',qty:1})===null);
const dep2=Object.assign({},dep,{nutri:it=>ctx.nutriProPolozku(it)});
const Ur={store:'Pekárna',date:'2026-10-07',items:[{name:'ROHLÍK',qty:10,price:3.5,lineTotal:35}]};
const Z=ctx.dnaZivinyData([Ur],9,2026,produkt,()=>null,()=>false,it=>ctx.nutriProPolozku(it));
t('rohlíky se teď započítají: 430 g × 290 kcal/100 g = 1 247 kcal',Math.round(Z.sum.kcal)===1247&&Z.pokryti===100,[Z.sum.kcal,Z.pokryti]);
t('výsledek ví, že šlo o obvyklou váhu',JSON.stringify(Z.obvykla)==='["rohlík"]');
t('Živiny měsíce i blok účtenky to přiznají (⚖️ Obvyklá váha kusu: rohlík 43 g)',/⚖️ Obvyklá váha kusu: rohlík 43 g/.test(ctx.dnaZivinyHTML(Z,9,2026))&&/⚖️ Obvyklá váha kusu: rohlík 43 g/.test(ctx.vyzivaUctenkaHTML(ctx.vyzivaUctenkaData(Ur,dep2),false)));

{ const t0=JSON.parse(R('taxonomie.json','../data/taxonomie.json')),nz=new Set();
  t0.oblasti.forEach(o=>o.podkategorie.forEach(p=>(p.nazvy||[]).forEach(n=>nz.add((typeof n==='string'?n:n.n).toLowerCase()))));
  const kl=Object.keys(vm.runInContext('OBVYKLA_VAHA',ctx));
  t('každý název v tabulce obvyklých vah je v taxonomii ('+kl.length+')',kl.length>=30&&kl.every(k=>nz.has(k)),kl.filter(k=>!nz.has(k))); }

console.log('── kotva při změně měsíce ──');
t('karta se pozná bez měsíce, roku a čísel',ctx.ffKotvaKlic({querySelector:()=>({textContent:'5 · Souhrn výdajů – Listopad 2026'})})===ctx.ffKotvaKlic({querySelector:()=>({textContent:'5 · Souhrn výdajů – Říjen 2026'})}));
t('NEGATIVNÍ: jiná karta má jiný klíč',ctx.ffKotvaKlic({querySelector:()=>({textContent:'Souhrn výdajů'})})!==ctx.ffKotvaKlic({querySelector:()=>({textContent:'Rozpočtové zdraví'})}));
//  falešná stránka: 3 karty, první viditelná pod hlavičkou je „Souhrn“ na 300 px; po překreslení se nad ní
//  objeví vyšší karta (+180 px) → kotva musí posunout o +180, aby Souhrn zůstal na 300 px
let posun=0;const karta=(tit,top)=>({_top:top,querySelector:()=>({textContent:tit}),getBoundingClientRect(){return{top:this._top-posun,bottom:this._top-posun+200};},offsetParent:{},getClientRects:()=>[1]});
let karty=[karta('Dlaždice listopad',-100+500),karta('Souhrn výdajů – Listopad 2026',300+500),karta('Graf',700+500)];
ctx.window.scrollY=500;posun=500;
ctx.document={querySelector:q=>q==='.page.active'?{querySelectorAll:()=>karty}:q.includes('topbar')?{getBoundingClientRect:()=>({bottom:70})}:null,getElementById:()=>null,querySelectorAll:()=>[]};
ctx.window.scrollBy=(x,y)=>{posun+=y;ctx.window.scrollY+=y;};
const k=ctx.ffKotvaZapamatuj();
t('zapamatuje první kartu pod hlavičkou (Souhrn na 300 px)',k&&/souhrn/.test(k.klic)&&k.top===300,k);
karty=[karta('Dlaždice říjen',-100+500),karta('Nová karta',100+500),karta('Souhrn výdajů – Říjen 2026',480+500),karta('Graf',880+500)];
ctx.ffKotvaVrat(k);
t('po překreslení vrátí Souhrn na stejné místo (posun +180 px)',karty[2].getBoundingClientRect().top===300&&posun===680,[karty[2].getBoundingClientRect().top,posun]);
ctx.window.scrollY=10;
t('NEGATIVNÍ: nahoře stránky se nic nedrží',ctx.ffKotvaZapamatuj()===null);
t('changeMonth: zapamatuj → překresli → drž',/updateMLabel\(\);\s*\/\/[^\n]*\n\s*const _k=ffKotvaZapamatuj\(\); _rp_force\(\); ffKotvaDrz\(_k\);/.test(R('helpers.js','../js/helpers.js')));

console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
