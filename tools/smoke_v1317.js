// FinanceFlow · smoke test · v13.17 (S31) · přeskenování položky nahradí kód + pojistka i u „Přiřadit k položce“ + focení na kartě skryté
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const ean=R('ean-sken.js','../js/ean-sken.js'), rc=R('receipts.js','../js/receipts.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const pick=(src,n)=>{const a=src.search(new RegExp('(async )?function '+n+'\\('));if(a<0)throw new Error('chybí '+n);let d=0,j=src.indexOf('{',src.indexOf(')',a));for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(a,k+1)}}};
const S={uiCfg:{},receipts:[
  {id:'r1',store:'Kaufland',date:'2026-12-01',items:[{name:'KLC Fazole 450g',ean:'8590000000017'},{name:'KLC Cocka cervena',ean:'8590000000024'}]},
  {id:'r2',store:'Kaufland',date:'2026-12-08',items:[{name:'KLC Cocka cervena',ean:'8590000000024'},{name:'JOG BILY 150G',ean:'8590000000031'}]},
  {id:'r3',store:'Kaufland',date:'2026-12-10',items:[{name:'JOG BILY 150G',ean:'8590000000048'}]}]};
const c={S,getData:()=>S,eanAliasKlic:(o,z)=>(String(o).toLowerCase()+'|'+String(z).toLowerCase()),String,Object,Array};
vm.createContext(c);vm.runInContext(pick(ean,'eanStaryKodJinde')+';this.f=eanStaryKodJinde;',c);
console.log('── přeskenování: starý kód jinde? ──');
const k=c.eanAliasKlic;
t('Fazole: špatný kód jen u téhle položky (stejná účtenka v editoru) → 0 = oprava, nahradí se',c.f(k('Kaufland','KLC Fazole 450g'),'8590000000017',JSON.parse(JSON.stringify(S.receipts[0])),0)===0);
t('Jogurt: starý kód má i jiná účtenka se stejnou zkratkou → 1 = další druh (zůstane)',c.f(k('Kaufland','JOG BILY 150G'),'8590000000031',S.receipts[2],0)===1);
t('jiný řádek téže účtenky se stejnou zkratkou se počítá',c.f(k('Kaufland','JOG BILY 150G'),'8590000000048',{id:'rX',store:'Kaufland',items:[{name:'JOG BILY 150G',ean:'8590000000048'},{name:'JOG BILY 150G',ean:'8590000000048'}]},0)===2);
t('uložená verze upravované účtenky se nepočítá (jen kopie v editoru)',c.f(k('Kaufland','KLC Fazole 450g'),'8590000000017',{id:'r1',store:'Kaufland',items:[{name:'KLC Fazole 450g',ean:'8590000000017'}]},0)===0);
console.log('── napojení v eanPrirad ──');
const pr=pick(ean,'eanPrirad');
t('oprava = starý kód není v předchozích druzích, zmizí ze seznamu a zapamatuje se jako odmítnutý',/const opravaSkenu = !!\(stary && klic0 && !cil\.dalsiDruh && eanStaryKodJinde\(klic0, stary, r, cil\.i\) === 0\);/.test(pr)
  &&/if \(stary && !opravaSkenu\) predtim\.push/.test(pr)&&/delete d0\[stary\]; _eanDruhyUloz\(klic0, d0\);/.test(pr)&&/eanZapamatujOdmitnuti\(klic0, stary\)/.test(pr));
t('hláška „Kód opraven – starý kód u položky nahrazen“',/Kód opraven – starý kód u položky nahrazen/.test(pr));
t('pojistka (kód u jiné zkratky ve stejném obchodě) i u „Přiřadit k položce z účtenky“',/eanKodJinde\(v\.ean, x\.obchod, x\.raw\)/.test(pick(ean,'eanPriradKPolozce')));
console.log('── focení OBALU skryté, tabulka živin od v13.31 zase jde vyfotit ──');
t('přepínač EAN_FOTO_KARTA = false',/const EAN_FOTO_KARTA = false;/.test(ean));
{ const d={escHtml:s=>String(s),eanMaZiviny:()=>false,eanBezZiviny:()=>false,eanBezZivin:()=>false,hasPremiumAccess:()=>true,encodeURIComponent};
  vm.createContext(d); vm.runInContext('const EAN_FOTO_KARTA = false, EAN_FOTO_ZIVINY = true;'+pick(ean,'eanFotoZivinyZap')+pick(ean,'eanFotoKartaZap')+pick(ean,'eanFotoPovolena')+pick(ean,'eanFotoTlacitkaHTML')+';this.h=eanFotoTlacitkaHTML;',d);
  const h=d.h('8590000000017',null,'x');
  t('skener / karta: obal bez 📸, tabulka živin s 📸, ✍️ ruční živiny a 🚫 Bez živin',!/'obal'/.test(h)&&/'ziviny'/.test(h)&&/✍️ Zadat živiny ručně/.test(h)&&/🚫 Bez živin/.test(h),h.slice(0,300)); }
t('Mapa položek: fotoBtn (obal) vrací prázdno, tabulka živin má vlastní přepínač',/const fotoBtn = \(druh, txt\) => \(typeof eanFotoKartaZap === 'function' && !eanFotoKartaZap\(\)\) \? '' :/.test(rc)&&/typeof eanFotoZivinyZap !== 'function' \|\| eanFotoZivinyZap\(\)/.test(rc));
console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1);
