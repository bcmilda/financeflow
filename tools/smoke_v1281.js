// FinanceFlow · smoke test · v12.81 · 🥗 Výživa (doc/PLAN-VYZIVA.md, fáze 1)
//  cesta: 🧾 Analýza účtenek → 🥗 Výživa
//  Milan: „výživové údaje nemají být v Učení – vlastní karta, data jen za 1 měsíc, ne 90 dní, bez přepínače“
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

console.log('── výpočet ──');
const V=ctx.vyzivaData(RC,9,2026,dep);
t('souhrn = Živiny v nákupu (stejný výpočet): 600 + 530 + 550 = 1 680 kcal',Math.round(V.d.sum.kcal)===1680,V.d.sum.kcal);
t('NEGATIVNÍ: účtenka ze září se do října nepočítá',Math.round(ctx.dnaZivinyData(RC,9,2026,produkt,()=>null,()=>false,()=>null).sum.kcal)===1680);
t('pokrytí: rohlíky bez živin 24 Kč z 274 Kč → 91 %',V.d.pokryti===91,V.d.pokryti);
t('na den: říjen má 31 dní',V.dni===31&&Math.round(V.naDen)===Math.round(1680/31),[V.dni,V.naDen]);
const sk=Object.fromEntries(V.skupiny.map(s=>[s.id,s]));
t('skupiny: mléčné 600 kcal, sladké 530, maso 550',Math.round(sk.mlecne.sum.kcal)===600&&Math.round(sk.sladke.sum.kcal)===530&&Math.round(sk.maso.sum.kcal)===550,V.skupiny.map(s=>[s.id,s.sum.kcal]));
t('skupiny dohromady = souhrn (každá živina)',['kcal','cukry','tuky','sul','bilkoviny','nasycene','vlaknina'].every(k=>Math.abs(V.skupiny.reduce((a,s)=>a+s.sum[k],0)-V.d.sum[k])<1e-6));
t('cukr: jogurty 72 g + čokoláda 55 g',Math.round(sk.mlecne.sum.cukry)===72&&Math.round(sk.sladke.sum.cukry)===55);
t('nákupy měsíce: 2 účtenky, nejnovější první',V.nakupy.length===2&&V.nakupy[0].r===U2&&V.nakupy[1].r===U1,V.nakupy.map(b=>b.datum));
t('nákup Kaufland: 1 130 kcal, pokrytí 81 %, Kč/1000 kcal z pokryté útraty',Math.round(V.nakupy[1].sum.kcal)===1130&&V.nakupy[1].pokryti===81&&Math.round(V.nakupy[1].naKcal)===Math.round(100/1130*1000),V.nakupy[1]);
t('nákupy dohromady = souhrn',Math.abs(V.nakupy.reduce((a,b)=>a+b.sum.kcal,0)-V.d.sum.kcal)<1e-6);
t('skupina z taxonomie: pečivo / mléčné / nápoje / nezařazené',ctx.vyzivaSkupinaTax({podId:'pecivo',oblastId:'potraviny'})==='pecivo'&&ctx.vyzivaSkupinaTax({podId:'jogurty',oblastId:'potraviny'})==='mlecne'&&ctx.vyzivaSkupinaTax({podId:'voda',oblastId:'napoje'})==='napoje'&&ctx.vyzivaSkupinaTax(null)==='ostatni');

console.log('── zobrazení ──');
S.receipts=RC;
const H=ctx.vyzivaHTML(V,9,2026);
const poradi=['Souhrn měsíce','Živiny měsíce','Podle skupin potravin','Nákupy měsíce','Cena talíře'].map(x=>H.indexOf(x));
t('pořadí karet: Souhrn → Živiny → Skupiny → Nákupy → Cena talíře',poradi.every((x,i)=>x>=0&&(!i||x>poradi[i-1])),poradi);
t('souhrn: kcal i kJ, vystačí dospělým, pokrytí',/1 680 kcal/.test(H.replace(/ /g,' '))&&/7 029 kJ/.test(H.replace(/ /g,' '))&&/Vystačí dospělým/.test(H)&&/91 %/.test(H));
t('bez odhadu celku (rozhodnutí 6)',!/odhad|dopočet|skutečně spíš/i.test(H.slice(0,H.indexOf('Živiny měsíce'))));
t('přepínač 7 živin u skupin',['Energie','Tuky','Nasycené','Cukry','Sůl','Bílkoviny','Vláknina'].every(x=>H.includes(`>${x}</button>`)));
ctx.window._vyz={z:'cukry'};
const Hc=ctx.vyzivaHTML(V,9,2026), iSk=Hc.indexOf('Podle skupin potravin'), blok=Hc.slice(iSk,Hc.indexOf('Nákupy měsíce'));
t('přepnuto na Cukry: mléčné 72 g výš než sladké 55 g, maso (0 g) se neukáže',blok.indexOf('Mléčné výrobky')<blok.indexOf('Sladkosti')&&!/Maso, uzeniny/.test(blok));
t('nákup otevře účtenku (index v S.receipts a klíč)',/vyzivaOtevriUctenku\(1,'/.test(H)&&/vyzivaOtevriUctenku\(0,'/.test(H));
t('Cena talíře za zvolený měsíc, ne 90 dní',/Z účtenek za říjen 2026/.test(H)&&!/90 dní/.test(H));
const T=ctx.chytreTalirPolozky(RC,'2026-10-01',{utrata:it=>ctx.lineAmt(it),ziviny:it=>(ctx.dnaKartaPolozky(it,produkt,()=>null,()=>null)||{}).n||null,jeJidlo:ctx.dnaJeJidlo,gramy:ctx.dnaMnozstvi},'2026-11-01');
t('Cena talíře: položky jen z října (září a listopad mimo)',T.length===3&&!T.some(p=>p.utrata===80),T.map(p=>p.nazev));
const H0=ctx.vyzivaHTML(ctx.vyzivaData(RC,6,2026,dep),6,2026);
t('měsíc bez jídla: jen jedna vysvětlující karta, žádné prázdné tabulky',(H0.match(/class="card"/g)||[]).length===1&&/zatím nemáš žádnou účtenku s jídlem/.test(H0));

console.log('── stránka ──');
const rc=R('receipts.js','../js/receipts.js'),pr=R('pruvodce.js','../js/pruvodce.js'),html=R('app.html','../app.html');
t('záložka 🥗 Výživa za Statistikou položek, obsah #vyzivaObsah',/id="utab-polstat"[\s\S]{0,200}id="utab-vyziva" onclick="switchUctenkyTab\(\\'vyziva\\',this\)">🥗 Výživa</.test(rc)&&/<div id="utab-vyziva-content" style="display:none"><div id="vyzivaObsah"><\/div><\/div>/.test(rc));
t('Výživa není Premium (Živiny byly v Učení zdarma)',!/UCTENKY_PREMIUM_TABS = \[[^\]]*'vyziva'/.test(rc));
t('Učení už Živiny ani Cenu talíře nekreslí, jen odkaz',!/id="dnaZiviny"/.test(rc)&&/jsou nově v záložce <b>Výživa<\/b>/.test(rc));
t('přepnutí záložky i překreslení stránky kreslí Výživu',/if\(tab==='vyziva' && typeof vyzivaKresli==='function'\) vyzivaKresli\(\);/.test(rc)&&/typeof vyzivaKresli === 'function'\) vyzivaKresli\(\)/.test(rc));
t('Průvodce: cesta i tlačítko vedou do Výživy',/Analýza účtenek → 🥗 Výživa/.test(pr)&&/switchUctenkyTab\('vyziva'/.test(pr));
t('skript vyziva.js je v app.html za chytre.js',/js\/chytre\.js\?v=[0-9a-f]{16}[^\n]*\n<script src="js\/vyziva\.js\?v=[0-9a-f]{16}"/.test(html));
console.log(`\n${ok} OK, ${bad} chyb`); if(bad) process.exitCode=1;
