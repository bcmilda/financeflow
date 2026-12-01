// FinanceFlow · smoke test · v12.86 · 🥗 Výživa fáze 4 – NOVA pruh, palmový olej, ultrazpracované ve Výživě,
//  worker: palma + normalizované složky (kv 3)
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



const W=R('worker.js','../cloudflare-worker/worker.js');
console.log('── worker: Open Food Facts ──');
t('stahuje analýzu složení a normalizované složky',/'ingredients_analysis_tags','ingredients_tags',\s*\]\.join\(','\)/.test(W));
const wf=(()=>{const c={console,Date,Math,JSON,Set,Array,String,Number,Object,parseFloat,isFinite};vm.createContext(c);
  const vy=n=>{const i=W.indexOf('function '+n+'(');let d=0,k=W.indexOf('{',i);for(;k<W.length;k++){if(W[k]==='{')d++;else if(W[k]==='}'){d--;if(!d)break;}}return W.slice(i,k+1);};
  vm.runInContext([W.match(/const eanTag = [^\n]*/)[0],W.match(/const eanStr = [^\n]*/)[0],W.match(/const EAN_STITKY = \{[\s\S]*?\};/)[0],vy('eanMnozstvi'),vy('eanCoicop'),vy('eanNormalizuj'),'this.N=eanNormalizuj;'].join('\n'),c);return c.N;})();
const P=a=>wf('8590000000011',Object.assign({product_name:'X',nutriments:{'energy-kcal_100g':100}},a),'off');
t('palmový olej ve složení → palma „ano“',P({ingredients_analysis_tags:['en:palm-oil','en:non-vegan']}).palma==='ano');
t('může obsahovat → „mozna“, bez → „ne“',P({ingredients_analysis_tags:['en:may-contain-palm-oil']}).palma==='mozna'&&P({ingredients_analysis_tags:['en:palm-oil-free']}).palma==='ne');
t('štítek „bez palmového oleje“ na obalu → „ne“',P({labels_tags:['en:no-palm-oil']}).palma==='ne');
t('NEGATIVNÍ: neznámo → klíč chybí (Firebase nesnese null)',!('palma' in P({ingredients_analysis_tags:['en:palm-oil-content-unknown']})));
const sl=P({ingredients_tags:['en:glucose-fructose-syrup','en:sugar','fr:sucre','en:sugar','en:rapeseed-oil']}).slozky;
t('normalizované složky: anglické, bez duplicit („glucose fructose syrup“)',JSON.stringify(sl)==='["glucose fructose syrup","sugar","rapeseed oil"]',sl);
t('nové schéma kv 3 → starší karta se jednou obnoví',/kv: 3,/.test(W)&&/!\(ulozeny\.kv >= 3\)/.test(W));
t('palma a složky se při obnově aktualizují (ne jen do prázdného)',/EAN_OFF_AKTUALIZOVAT = \[[^\]]*'palma', 'slozky'\]/.test(W));

console.log('── karta výrobku: NOVA pruh ──');
const nv=ctx.eanNovaPruhHTML(4);
t('NOVA 4 → „4 · ultrazpracované“, zvýrazněný 4. dílek',/4 · ultrazpracované/.test(nv)&&(nv.match(/opacity:1/g)||[]).length===1&&(nv.match(/opacity:0?\.28/g)||[]).length===3);
t('NOVA 1 → zelená „nezpracované“',/color:#22c55e">1 · nezpracované/.test(ctx.eanNovaPruhHTML(1)));
t('NEGATIVNÍ: bez NOVA žádný pruh',ctx.eanNovaPruhHTML(null)===''&&ctx.eanNovaPruhHTML(7)==='');
t('palmový olej: „🌴 palmový olej“ / „může obsahovat“',/🌴 palmový olej</.test(ctx.eanPalmaHTML({palma:'ano'}))&&/🌴 může obsahovat palmový olej/.test(ctx.eanPalmaHTML({palma:'mozna'})));
t('NEGATIVNÍ: „bez palmového oleje“ jen jednou (štítek z obalu má přednost)',ctx.eanPalmaHTML({palma:'ne',stitky:['bez palmového oleje']})===''&&/bez palmového oleje/.test(ctx.eanPalmaHTML({palma:'ne'})));
const es=R('ean-sken.js','../js/ean-sken.js'),rc=R('receipts.js','../js/receipts.js');
t('skener i Mapa položek: místo štítku „NOVA x“ pruh',!/>NOVA \$\{p\.nova\}/.test(es)&&!/NOVA \$\{p\.nova\} · /.test(rc)&&/\$\{eanNovaPruhHTML\(p\.nova\)\}/.test(es)&&/eanNovaPruhHTML\(p\.nova\)/.test(rc));

console.log('── 🥗 Výživa: ultrazpracované ──');
vm.runInContext(`_eanProdukty['${JOG}'].nova=3;_eanProdukty['${COK}'].nova=4;_eanProdukty['${COK}'].palma='ano';_eanProdukty['${KUR}'].nova=1;`,ctx);
const V=ctx.vyzivaData(RC,9,2026,dep);
t('útrata podle NOVA: 1 = 150, 3 = 60, 4 = 40 Kč',V.nova.u[1]===150&&V.nova.u[3]===60&&V.nova.u[4]===40,V.nova.u);
t('ultrazpracované = 40 / 250 = 16 %',V.nova.ultra===16);
t('NOVA známá u 250 z 274 Kč útraty za jídlo (rohlík bez kódu) = 91 %',V.nova.pokryti===91,V.nova.pokryti);
t('palmový olej v 1 výrobku (čokoláda se počítá jednou)',V.nova.palma===1);
const h=ctx.vyzivaSouhrnHTML(V,'Říjen 2026');
t('Souhrn: „Ultrazpracované (NOVA 4) 16 % útraty“ + pruh + palmový olej',/Ultrazpracované \(NOVA 4\)<\/span><b[^>]*>16 % útraty/.test(h)&&/🌴 Palmový olej v 1 výrobku/.test(h)&&/Míra zpracování je známá u 91 % útraty za jídlo/.test(h));
vm.runInContext(`['${JOG}','${COK}','${KUR}'].forEach(k=>{delete _eanProdukty[k].nova;delete _eanProdukty[k].palma;});`,ctx);
const V0=ctx.vyzivaData(RC,9,2026,dep);
t('NEGATIVNÍ: bez známé NOVA se řádek vůbec neukáže',V0.nova.ultra===null&&!/Ultrazpracované/.test(ctx.vyzivaSouhrnHTML(V0,'x')));

console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
