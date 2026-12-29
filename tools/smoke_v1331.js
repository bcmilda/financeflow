// FinanceFlow · smoke test · v13.31 (S31): focení živin zpět, 0,71 → 0,7l, písmeno C, křupky, nebalené pečivo
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,400))}};
const el={};const c={console,Math,JSON,String,Object,Set,Map,Array,Promise,Date,Number,RegExp,isNaN,isFinite,parseFloat,parseInt,setTimeout:()=>0,clearTimeout(){},fetch:()=>Promise.resolve({ok:false}),
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}},navigator:{onLine:false},
  document:{getElementById:id=>el[id]||null,createElement:()=>({style:{},dataset:{}}),body:{appendChild(){}},addEventListener(){},querySelector:()=>null},
  escHtml:x=>String(x==null?'':x),addEventListener(){}};
c.window=c;vm.createContext(c);
vm.runInContext(R('helpers.js','../js/helpers.js'),c);
vm.runInContext(R('taxonomie.js','../js/taxonomie.js'),c);
vm.runInContext(R('nutri.js','../js/nutri.js'),c);
vm.runInContext(R('ean-sken.js','../js/ean-sken.js'),c);
const rc=R('receipts.js','../js/receipts.js');
const pick=(s,n)=>{const i=s.indexOf('function '+n+'(');let d=0,j=s.indexOf('{',i);for(;j<s.length;j++){if(s[j]==='{')d++;if(s[j]==='}'&&!--d)break}return s.slice(i,j+1)};
vm.runInContext(['rcptOpravObjemy','rcptOdeberPismenoDph','rpMapaNavrh','_gramazOk','gramazPolozky'].map(n=>pick(rc,n)).join('\n')+";var GRAMAZ_ZDROJ={};",c);
c.taxNastav(JSON.parse(R('taxonomie.json','../data/taxonomie.json')));
c.save=()=>{c._ulozeno=(c._ulozeno||0)+1};c.getData=()=>c.S0;
vm.runInContext('var S={receipts:[],transactions:[],uiCfg:{},categories:[{id:"cat1",name:"Nákupy potravin"},{id:"cat9",name:"Drogerie"}]};this.S0=S;',c);
c.lineAmt=it=>(it.lineTotal!=null?it.lineTotal:(it.price||0)*(it.qty||1));

console.log('── 0,71 → 0,7l ──');
const o=(a,b)=>c.ocrObjemOprav(a,b);
t('YO sirup 0,71 → 0,7l',o('YO sirup bezový květ 0,71')==='YO sirup bezový květ 0,7l',o('YO sirup bezový květ 0,71'));
t('s písmenem DPH: 0,71 C → 0,7l C',o('YO sirup bezovy květ 0,71 C')==='YO sirup bezovy květ 0,7l C');
t('0,331 · 1,51 · 0.51 · 6x0,51',o('Cola 0,331')==='Cola 0,33l'&&o('Mattoni 1,51')==='Mattoni 1,5l'&&o('Birell 0.51')==='Birell 0.5l'&&o('PIVO 6x0,51')==='PIVO 6x0,5l');
t('Nektar 11 → 1l jen když to potvrdí výklad AI',o('Purissima Mango Nektar 11','Purissima Mango Nektar 1l')==='Purissima Mango Nektar 1l'&&o('Purissima Mango Nektar 11')==='Purissima Mango Nektar 11');
t('Pivo 11 (jedenáctka) se nemění',o('Gambrinus 11','Gambrinus 11°')==='Gambrinus 11'&&o('Pivo 11 0,5l')==='Pivo 11 0,5l');
t('co už jednotku má nebo není objem, zůstane',['Mléko 1,5% 1l','Sýr 0,71 kg','Banány 0,91','Vejce M 10','Olej 0,75l','Káva 21 g','Kód 0,715'].every(x=>o(x)===x),['Mléko 1,5% 1l','Sýr 0,71 kg','Banány 0,91','Vejce M 10','Olej 0,75l','Káva 21 g','Kód 0,715'].map(x=>o(x)));
{const r={items:[{name:'YO sirup bezový květ 0,71',nazevAI:'YO sirup bezový květ 0,7l'},{name:'Máslo 250g'}]};
 t('po přečtení účtenky se opraví název a zbytečný návrh AI zmizí',c.rcptOpravObjemy(r)===1&&r.items[0].name==='YO sirup bezový květ 0,7l'&&!r.items[0].nazevAI,r);}
{const g=c.gramazPolozky({name:'YO sirup bezový květ 0,71'});t('balení na starší účtence = 700 ml',g&&g.m===700&&g.j==='ml',g);}
t('oprava běží na všech cestách čtení (2× editor, 1× offline fronta)',(rc.match(/rcptOpravObjemy\(receipt\);/g)||[]).length===2&&/rcptOpravObjemy\(receipt\)/.test(R('offline-sync.js','../js/offline-sync.js')));

console.log('── paměť kódu: C na konci a jiný objem ──');
const EAN='9001400004835';
const kl=(a)=>c.eanAliasKlic('Penny Market',a);
t('„0,71 C“ × „0,71“ × „0,7l“ = stejná zkratka',c.eanStejnaZkratka(kl('YO sirup bezovy květ 0,71 C'),kl('YO sirup bezový květ 0,71'))&&c.eanStejnaZkratka(kl('YO sirup bezovy květ 0,71 C'),kl('YO sirup bezový květ 0,7l'))&&c.eanStejnaZkratka(kl('YO sirup bezový květ 0,7l C'),kl('YO sirup bezový květ 0,71')),[kl('YO sirup bezovy květ 0,71 C'),kl('YO sirup bezový květ 0,7l C')]);
t('jiný objem, jiný obchod, jiné písmeno (Vitamin C × D) stejné nejsou',!c.eanStejnaZkratka(kl('YO sirup bezový květ 0,7l'),kl('YO sirup bezový květ 0,51'))&&!c.eanStejnaZkratka(kl('YO sirup 0,7l'),c.eanAliasKlic('Lidl','YO sirup 0,7l'))&&!c.eanStejnaZkratka(kl('Vitamin sumive C'),kl('Vitamin sumive D')));
c.S0.receipts=[{id:1,store:'Penny Market',date:'2026-11-01',items:[{name:'YO sirup bezovy květ 0,71 C',ean:EAN,price:49.9}]},{id:2,store:'Penny Market',date:'2026-11-09',items:[{name:'YO sirup bezovy květ 0,71 C',ean:EAN,price:49.9}]}];
{const it=[{name:'YO sirup bezový květ 0,7l',price:49.9},{name:'YO sirup bezový květ 0,71',price:49.9},{name:'YO sirup malina 0,7l',price:49.9}];
 c.eanDoplnSeznam(it,'Penny Market',{},{}, {});
 t('nová účtenka dostane kód sama (malina ne)',it[0].ean===EAN&&it[1].ean===EAN&&!it[2].ean,it);}
t('varování „kód už máš u jiné položky“ se neukáže',c.eanKodJinde(EAN,'Penny Market','YO sirup bezový květ 0,71')===null);
t('u opravdu jiné položky se ukáže dál',(c.eanKodJinde(EAN,'Penny Market','KLC Fazole 450g')||{}).n===2);

console.log('── křupky ──');
{const n=c.taxNavrh('Křupky arašídové 100g');t('taxonomie: arašídové křupky (01.1.1.9.0)',n&&n.info.nazev==='arašídové křupky'&&n.info.coicop5==='01.1.1.9.0'&&n.info.podId==='trvanlive-pecivo',n);}
{const z=c.eanDruhZNazvu('Křupky arašídové Solty').map(x=>x.nazev);t('návrh druhu: arašídové křupky první, krupice ani arašídy ne',z[0]==='arašídové křupky'&&!z.includes('krupice')&&!z.includes('arašídy'),z);}
t('dřívější návrh funguje (Kešu Asia style → kešu)',c.eanDruhZNazvu('Kešu Asia style').some(x=>x.nazev==='kešu'));

console.log('── pečivo ──');
const D=(x)=>{const n=c.taxNavrh(x);return n&&['presne','slova','tvar','past'].includes(n.jistota)?n.info.nazev:null};
[['KAJZERKA 57G','kaiserka'],['KAJZ.CEREAL.','kaiserka'],['Rohlíček makový','rohlík'],['TOUST SVETLY','toustový chléb'],['Kroasan čoko','croissant'],['Koblihy s marmeládou','kobliha'],['TASKA JABLECNA','šáteček'],['KORNSPITZ 60G','vícezrnné pečivo'],['PLETYNKA MAK','pletýnka'],['SYR.TYCKA','slané pečivo'],['Skořicová rolka','skořicový šnek'],['STRUDL MAK','záviny'],['CHL.KONZUM. 1KG','chléb']]
  .forEach(([a,b])=>t(`„${a}“ → ${b}`,D(a)===b,D(a)));
[['Kuře chl. celé','toustový chléb'],['Šunka chl. krájená','chléb'],['Kapsička jablko banán','sladké pečivo'],['Toustovač Sencor','toustový chléb'],['Papírová taška velká','šáteček'],['Vanilkové rohlíčky','rohlík'],['Loupačka brambor','loupák']]
  .forEach(([a,b])=>t(`past nechytne „${a}“`,D(a)!==b&&D(a)!=='chléb',D(a)));
t('Toustový sýr zůstává sýr',D('Toustový sýr plátky 100g')==='sýr plátky');

console.log('── nebalené: nejbližší druh a ruční výběr ──');
vm.runInContext("_nutriMapa={rohlik:'0196',dalamanek:'0203'};_nutriHodnoty={'0196':{n:'Rohlík',kcal:290,e:1},'0203':{n:'Dalamánek',kcal:250,e:1}};_nutriUpr={};",c);
{const n=c.nutriProTax('kaiserka','KAJZERKA 57G');t('kaiserka bez vlastní potraviny → rohlík, přiznáno na kartě',n&&n.kcal===290&&n.nahrada==='rohlík'&&/nejbližšího druhu: <b>rohlík/.test(c.nutriZdrojHTML(n)),n);}
t('sladké pečivo náhradu nedostane',c.nutriProTax('croissant','CROISSANT')===null&&c.nutriProTax('kobliha','')===null);
t('vlastní potravina má přednost',(vm.runInContext("_nutriMapa.houska='0203';nutriProTax('houska','')",c)||{}).kcal===250);
const it={name:'BOCHANEK DOMACI 60G',price:9,qty:2,itemCatId:'cat1'};
c.S0.receipts=[{date:'2026-12-05',store:'Lidl',items:[it,{name:'BOCHANEK DOMACI',price:9,itemCatId:'cat1'},{name:'CROISSANT MASL.',price:15,itemCatId:'cat1'},{name:'JAR LEMON',price:50,itemCatId:'cat9'},{name:'Čokoláda Milka',price:30,itemCatId:'cat1'}]}];
{const X=c.nebaleneChybi(c.S0.receipts,11,2026,c.S0);
 t('karta: neznámé 1× (2 nákupy), drogerie a balené ne; croissant = chybí hodnoty',X.bezDruhu.length===1&&X.bezDruhu[0].n===2&&X.bezHodnot.join()==='croissant',X);}
t('před výběrem bez živin',!c.nutriProPolozku(it,c.S0));
t('výběr se uloží a platí i pro název bez gramáže a jiný obchod',c.nebaleneUloz(it.name,'rohlik')&&c._ulozeno>0&&(c.nutriProPolozku({name:'Bochánek domácí'},c.S0)||{}).kcal===290&&c.nebaleneDruh('Bochanek domaci 80g').nazev==='rohlík');
t('karta řekne, že druh vybral uživatel',c.rpMapaNavrh('BOCHANEK DOMACI 60G',c.S0).zdrojTax==='ty'&&/druh jsi vybral ty/.test(rc));
t('výrobek s čárovým kódem ruční druh nepřebije',!((c.rpMapaNavrh('BOCHANEK DOMACI 60G',c.S0,'8594000000048')||{}).tax));
t('z karty zmizí',c.nebaleneChybi(c.S0.receipts,11,2026,c.S0).bezDruhu.length===0);
t('zrušení výběru',c.nebaleneUloz(it.name,'')&&!c.nebaleneDruh(it.name));
t('pole Druh „Rohlík“ napojí taky, „Pečivo“ ne',c.nebaleneZDruhu(it,'Rohlík')&&c.nebaleneDruh(it.name).nazev==='rohlík'&&!c.nebaleneZDruhu({name:'XY'},'Pečivo'));
t('našeptávač Druh zná nebalené druhy',c.nebaleneNazvy().includes('Rohlík')&&/nebaleneNazvy\(\)/.test(rc));

console.log('── admin NutriDatabáze ──');
{const N={'1':'Kobliha s džemem','2':'Koláč tvarohový','3':'Kolínka','4':'Chléb toustový','5':'Mléko'};
 t('návrh podle názvu: kobliha, koláč (ne kolínka)',c.nutriAdminNavrhy('kobliha',N).join()==='1'&&c.nutriAdminNavrhy('koláč',N).join()==='2',[c.nutriAdminNavrhy('kobliha',N),c.nutriAdminNavrhy('koláč',N)]);}
t('hromadné potvrzení se ptá a hlásí průběh',/function nutriAdminPotvrdVse[\s\S]{0,700}confirm\(/.test(R('nutri.js','../js/nutri.js')));

console.log('── focení tabulky živin ──');
{const h=c.eanFotoTlacitkaHTML(EAN,null,'x');
 t('tlačítko je zpět, obal zůstává skrytý',/Vyfotit tabulku živin/.test(h)&&/z galerie/.test(h)&&!/Vyfotit obal/.test(h)&&/Zadat živiny ručně/.test(h),h.slice(0,300));}
t('i v kartě výrobku a přímo ve formuláři',/eanFotoZivinyZap\(\)\) \? `<button class="btn btn-sm btn-primary"/.test(rc)&&/Vyfotit místo opisování/.test(R('ean-sken.js','../js/ean-sken.js')));
console.log(`\n${ok} ✅  ${bad} ❌`); process.exit(bad?1:0);
