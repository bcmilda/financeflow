// FinanceFlow · smoke test · v13.09 (S31) · 📷 K vyřízení bez „velké tabulky“, načítání všech kódů po dávkách, jen čtení
//  Milan: „proč se mi vždy ukazuje taková velká tabulka, když chci naskenovat účtenku?“
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const es=R('ean-sken.js','../js/ean-sken.js'), nakup=R('nakup.js','../js/nakup.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const pick=n=>{const a=es.indexOf('function '+n+'(');if(a<0)throw new Error('chybí '+n);let d=0,j=es.indexOf('{',a);for(let k=j;k<es.length;k++){if(es[k]==='{')d++;else if(es[k]==='}'){d--;if(!d)return es.slice(a,k+1)}}};
const pickAsync=n=>'async '+pick(n);

console.log('── 📷 K vyřízení: přiřazené kódy, které se ještě kontrolují, nejsou řádky ──');
const eany=Array.from({length:150},(_, i)=>'K'+i);
const D={receipts:[{items:eany.map(e=>({name:'Polozka '+e,ean:e})).concat([{name:'X'}])}],
  uiCfg:{eanSken:eany.map((e,i)=>({e,k:i})).concat([{e:'NOVY',k:999}])}};
const se={escHtml:s=>String(s),_eanProdukty:{},_eanMojeNazvy:{},_eanZkouseno:new Set(),Date,Set,Object,String,Math,S:D,Promise,
  window:{_currentUser:{uid:'u',getIdToken:async()=>'t'}},EAN_DB:'https://db',fetchu:0,workeru:0};
se.fetch=async u=>{se.fetchu++;const e=u.match(/eanProdukty\/(\w+)\.json/)[1];return{ok:true,json:async()=>({stav:'nalezeno',nazev:'Výrobek '+e,nazevCesky:true})}};
se.eanDotaz=async()=>{se.workeru++;return{}};
vm.createContext(se);
vm.runInContext(['eanProduktZCache','eanNazevVyrobku','eanNaskenovane','eanNazvyZUctenek','eanKVyrizeni','eanKVyrizeniStav','eanNaskenovaneHTML'].map(pick).join('\n')
  +'\n'+pickAsync('eanNactiProdukt')+'\n'+pickAsync('eanNactiVse')+'\n'+pickAsync('eanNactiVseDavky'),se);
let st=se.eanKVyrizeniStav(D);
t('nic nenačteno: řádek jen nepřiřazený kód (1), 150 přiřazených se „kontroluje“',st.radky.length===1&&st.radky[0].ean==='NOVY'&&st.kontroluji===150,{r:st.radky.length,k:st.kontroluji});
let h=se.eanNaskenovaneHTML(D);
t('seznam: „K vyřízení (1)“ + jeden řádek „⏳ Kontroluji 150 naskenovaných výrobků…“',h.includes('K vyřízení (1)')&&h.includes('⏳ Kontroluji 150 naskenovaných výrobků…')&&(h.match(/načítám…/g)||[]).length<=1);
(async()=>{
  let davek=0; const n=await se.eanNactiVseDavky(D.uiCfg.eanSken.map(x=>x.e),()=>davek++);
  t('načte VŠECHNY kódy po dávkách (151 → 2 dávky), dřív jen 80',Object.keys(se._eanProdukty).length===151&&davek===2,{k:Object.keys(se._eanProdukty).length,davek});
  t('hromadné načtení jen čte – žádný dotaz na worker (AI)',se.workeru===0,se.workeru);
  st=se.eanKVyrizeniStav(D); h=se.eanNaskenovaneHTML(D);
  t('po načtení: kontroluje 0, zůstal jen nepřiřazený kód',st.kontroluji===0&&st.radky.length===1&&!h.includes('Kontroluji'));
  //  bez sítě: kód se nepodařilo načíst → není „chybí název“ a nenačítá se dokola
  se._eanProdukty={}; se._eanZkouseno=new Set(); se.fetch=async()=>{throw new Error('offline')};
  await se.eanNactiVseDavky(['Z1','Z2']);
  t('selhané kódy se zapamatují a znovu se nezkouší',se._eanZkouseno.has('Z1')&&(await se.eanNactiVse(['Z1','Z2'],true))===0);
  const D2={receipts:[{items:[{name:'Rohlík',ean:'Z1'}]}],uiCfg:{eanSken:[{e:'Z1',k:1}]}}; se.S=D2;
  const k=se.eanKVyrizeni(D2);
  t('nenačtený (bez sítě) přiřazený kód není „chybí název“ a nezůstane v seznamu',k.length===0||(!k[0].bezNazvu&&k[0].nacteno),k);
  //  otevření jedné karty dál smí volat worker (doplnění českého názvu)
  se._eanZkouseno=new Set(); se.fetch=async()=>({ok:true,json:async()=>({stav:'nalezeno',nazev:'Milka',kdy:Date.now(),kv:3})});
  se.workeru=0; await se.eanNactiProdukt('AI1');
  t('jedna karta bez českého názvu → worker (AI) jako dřív',se.workeru===1,se.workeru);
  se.workeru=0; await se.eanNactiProdukt('AI2',true);
  t('…ale s jenCist ne',se.workeru===0);
  t('Moje výrobky i K vyřízení načítají po dávkách',/eanNactiVseDavky\(eanMojeVyrobky\(S\)\.map\(z => z\.ean\), kresli\)/.test(es)&&/eanNactiVseDavky\(eanNaskenovane\(S\)\.map\(x => x\.ean\), kresli\)/.test(es));
  t('hledání v Nákupním seznamu (v13.08) jen čte – bez AI',/eanNactiVseDavky\(eany\)\.catch/.test(nakup)&&!/await eanNactiVse\(eany\)/.test(nakup));
  console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
})();
