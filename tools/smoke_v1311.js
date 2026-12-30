// FinanceFlow · smoke test · v13.11 (S31)
//  Revolut v Doručených · peněženka se nepřepíše jednou změnou · název karty z přední strany / Open Food Facts
//  · pojistka proti špatnému kódu u položky
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const sms=R('sms-import.js','../js/sms-import.js'), ib=R('inbox.js','../js/inbox.js'), es=R('ean-sken.js','../js/ean-sken.js'), rc=R('receipts.js','../js/receipts.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const pick=(src,n)=>{const a=src.indexOf('function '+n+'(');if(a<0)throw new Error('chybí '+n);let d=0,j=src.indexOf('{',a);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(a,k+1)}}};

console.log('── 📱 Revolut v Doručených ──');
const c={console,getData:()=>({categories:[]}),ffDnes:()=>'2026-12-10',window:{},document:{getElementById:()=>null}};
vm.createContext(c); vm.runInContext(sms+';this.P=parseBankNotification;',c);
let p=c.P('Revolut: Claude 🛍️ Zaplaceno 6,70 € (7,26 US$) u Claude Zůstatek EUR: 69,75 €');
t('„Zaplaceno 6,70 € (7,26 US$) u Claude“ → výdaj 6,70 EUR, Claude',p&&p.type==='expense'&&p.amount===6.7&&p.currency==='EUR'&&p.merchant==='Claude',p);
p=c.P('Revolut: Převod byl odeslán ✅ Poslali jste 8 € uživateli Jan Novák. Dorazí během pár sekund.');
t('„Poslali jste 8 € uživateli Jan Novák.“ → výdaj 8 EUR, Jan Novák',p&&p.type==='expense'&&p.amount===8&&p.currency==='EUR'&&p.merchant==='Jan Novák',p);
p=c.P('You sent €15.50 to Anna. ');
t('anglicky „You sent €15.50 to Anna“',p&&p.amount===15.5&&p.currency==='EUR'&&p.merchant==='Anna',p);
p=c.P('Revolut: DAVID SIMOTA Vám posílá 20 €. Klepnutím poděkujte 💰');
t('starší vzor (příchozí 20 €) dál funguje',p&&p.type==='income'&&p.amount===20);
p=c.P('Revolut: -250 CZK ALBERT');
t('starší vzor (-250 CZK ALBERT) dál funguje',p&&p.amount===250&&p.merchant==='ALBERT');

console.log('── 👛 zapamatovaná peněženka ──');
t('zapamatuje se jen první volba (existující se nepřepíše) a ne peněženka v jiné měně',/if \(ident && wallet && !_pam\[ident\] && !_jinaMena\) S\.uiCfg\.inboxPenezenky/.test(ib));
t('korunová platba do eurové peněženky se nejdřív zeptá',/const _jinaMena = !!_wObj && _wCur !== 'CZK' && _wCur !== _pCur;/.test(ib)&&/by se v ní počítala jako/.test(ib));

console.log('── 🏷️ název karty ──');
const e={S:{uiCfg:{karty:{e8590001:{nazevObal:'Jahodový džus'}}}},_eanMojeNazvy:{'8590002':{nazev:'Můj opis popisku'}},String,Object};
vm.createContext(e); vm.runInContext(pick(es,'eanNazevVyrobku'),e);
t('napárováno přes Open Food Facts česky → jejich název',e.eanNazevVyrobku({nazevCesky:true,nazev:'Relax jahoda',nazevPopisek:'ovocný nápoj z koncentrátu jahodový'},'8590001')==='Relax jahoda');
t('jinak přední strana obalu (tvůj opis) před CZ popiskem',e.eanNazevVyrobku({nazev:'Erdbeer',nazevPopisek:'ovocný nápoj z koncentrátu jahodový'},'8590001')==='Jahodový džus');
t('přední strana z fotky komunity',e.eanNazevVyrobku({nazev:'X',nazevObal:'Relax jahoda',nazevPopisek:'ovocný nápoj'},'1')==='Relax jahoda');
t('bez přední strany: tvůj opis CZ popisku',e.eanNazevVyrobku({nazev:'X',nazevPopisek:'Popisek'},'8590002')==='Můj opis popisku');
t('bez všeho: fotka popisku → český návrh → původní',e.eanNazevVyrobku({nazev:'X',nazevPopisek:'Popisek'},'9')==='Popisek'&&e.eanNazevVyrobku({nazev:'X',nazevCs:'Česky'},'9')==='Česky'&&e.eanNazevVyrobku({nazev:'X'},'9')==='X');
t('název z fotky obalu (zdroj „fotka obalu“) nepřebije přední stranu',e.eanNazevVyrobku({nazevCesky:true,nazev:'z fotky',zdroj:'fotka obalu'},'8590001')==='Jahodový džus');
t('karta: „používá se v appce“ i u přední strany; tlačítko Opravit před focením',/const _obalVAppce = obal && obal === titul/.test(rc)&&/akce\(tlacitka, \.\.\.tl\)/.test(rc));
t('karty bez kódu: přední strana před CZ popiskem',/z\.hlavniNazev \|\| _lk\.nazevObal \|\| _lk\.nazevPopisek/.test(rc)&&/lok\.nazevObal \|\| lok\.nazevPopisek \|\| z\.mapa\?\.konkretni/.test(rc));

console.log('── 🔍 pojistka proti špatnému kódu ──');
const k={String,Object,normalizeStoreName:o=>/kaufland/i.test(o)?'Kaufland':o,eanAliasKlic:(o,n)=>((/kaufland/i.test(o)?'Kaufland':o)+'|'+n).toLowerCase()};
vm.createContext(k); vm.runInContext(pick(es,'eanKodJinde'),k);
const D={receipts:[
  {store:'Kaufland česká republika v.o.s.',date:'2026-11-01',items:[{name:'KLC Cocka cervena 500g',ean:'111',eanNazev:'Čočka červená'}]},
  {store:'Kaufland',date:'2026-11-20',items:[{name:'KLC Cocka cervena 500g',ean:'111'},{name:'KLC Fazole 450 g',ean:'222'}]},
  {store:'Kaufland',date:'2026-11-25',items:[{name:'KLC Cocka cervena 500g',ean:'111'}]},
  {store:'Billa',date:'2026-11-02',items:[{name:'Cocka 500 g',ean:'111'}]}]};
let j=k.eanKodJinde('111','Kaufland','KLC Fazole 450 g',D);
t('kód čočky u „KLC Fazole“ v Kauflandu → varování (3× u KLC Cocka cervena)',j&&j.n===3&&/Cocka/.test(j.zkratka)&&j.nazev==='Čočka červená',j);
t('stejná zkratka → bez varování',k.eanKodJinde('111','Kaufland','KLC Cocka cervena 500g',D)===null);
t('jiný obchod (Billa jiná zkratka) se nehlídá',k.eanKodJinde('111','Albert','Cocka cervena',D)===null);
t('nový kód → bez varování',k.eanKodJinde('999','Kaufland','KLC Fazole 450 g',D)===null);
t('eanPrirad se před přiřazením zeptá',/const j = typeof eanKodJinde === 'function' \? eanKodJinde\(v\.ean, cil\.obchod, cil\.raw\) : null;/.test(es)&&/Patří opravdu k/.test(es));
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
