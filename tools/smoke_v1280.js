// FinanceFlow · smoke test · v12.80 · opravy z S30 (Druh, podkategorie, Mysli≠myš, záruka do data, obchodník
//  z notifikace, srovnání potravin, kalkulačky v okně)
const vm=require('vm'),fs=require('fs'),path=require('path');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const rc=R('js/receipts.js');
const vyber=(src,n)=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('chybí '+n);let d=0,k=src.indexOf('{',i);for(;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)break;}}return src.slice(i,k+1);};

console.log('── Druh: zelené pole, ne bílý rámeček ──');
t('Druh má zase platný styl (průhledné, bez rámečku, zelené písmo)',/id="rp_tag_\$\{i\}"[^>]*onblur="ffNasSkryj\(\)" style="flex:1;min-width:0;width:100%;background:transparent;border:none;color:var\(--income\)/.test(rc));
t('NEGATIVNÍ: v editoru nikde rozbitý atribut style=""…',!/style=""[a-z]/.test(rc));

console.log('── paměť: jen kategorie ──');
const g=vyber(rc,'guessItemCatId');
t('zapamatovaná volba vrací kategorii bez podkategorie',/if\(cat1\) return \{catId: cat1\.id, catName: cat1\.name, subcat: '', fromMemory: true\};/.test(g));
t('při uložení se podkategorie položky nepamatuje',/if\(it\._rucne\) saveCategoryMapping\(it\.name, it\.itemCatId, '', 'uzivatel'\);/.test(rc)&&/else if\(it\._fromMemory\) saveCategoryMapping\(it\.name, it\.itemCatId, ''\);/.test(rc));
t('změna podkategorie v editoru se do paměti nezapisuje',!/saveCategoryMapping\(r\.items\[i\]\.name, r\.items\[i\]\.itemCatId, subcatEl\.value/.test(rc));

console.log('── odhad podle názvu: Mysli ≠ myš ──');
const c={console,Math,JSON,String,Object,Set,Array,Promise,fetch:()=>Promise.resolve({ok:false})}; c.window=c; vm.createContext(c);
vm.runInContext(R('js/helpers.js'),c); vm.runInContext(R('js/taxonomie.js'),c);
c.taxNastav(JSON.parse(R('data/taxonomie.json')));
const n=x=>{const r=c.taxNavrh(x);return r?r.info.id+'|'+r.info.podId:'';};
t('„Mysli čok.ořech.750g Emco“ → müsli/cereálie, ne myš',/cerealie/.test(n('Mysli čok.ořech.750g Emco'))&&!/^mys\|/.test(n('Mysli čok.ořech.750g Emco')),n('Mysli čok.ořech.750g Emco'));
t('„Mysli s ovoc.750g“ → cereálie',/cerealie/.test(n('Mysli s ovoc.750g')),n('Mysli s ovoc.750g'));
t('„Myš bezdrátová“ dál → elektronika',/^mys\|/.test(n('Myš bezdrátová Logitech')),n('Myš bezdrátová Logitech'));
t('delší slova dál poznají tvar („Banány“ → banán)',/^banan\|/.test(n('Banány 1kg')),n('Banány 1kg'));

console.log('── záruka do data ──');
const z={}; vm.createContext(z); vm.runInContext('const DOKLAD_VAROVANI_DNI=60;'+vyber(rc,'dokladZaruka')+vyber(rc,'dokladZarukaVstup'),z);
const vs=x=>JSON.stringify(z.dokladZarukaVstup(x));
t('„24“ = 24 měsíců, „0“ = bez záruky',vs('24')==='{"mes":24}'&&vs('0')==='{"mes":0}');
t('„31.1.2027“, „31. 1. 2027“ i „2027-01-31“ = datum',vs('31.1.2027')==='{"do":"2027-01-31"}'&&vs('31. 1. 2027')==='{"do":"2027-01-31"}'&&vs('2027-01-31')==='{"do":"2027-01-31"}');
t('nesmysl („31.2.2027“, „abc“, „500“) se odmítne',z.dokladZarukaVstup('31.2.2027')===null&&z.dokladZarukaVstup('abc')===null&&z.dokladZarukaVstup('500')===null);
const dnes=new Date('2026-11-26T10:00:00').getTime();
const zr=z.dokladZaruka({date:'2026-11-16',warrantyDo:'2027-01-31'},dnes);
t('datum má přednost: „záruka do 31. 1. 2027“',zr.stav==='plati'&&/31\. 1\. 2027/.test(zr.text),zr);
t('měsíce fungují jako dřív',z.dokladZaruka({date:'2026-11-16',warrantyMonths:3},dnes).stav==='plati'&&z.dokladZaruka({date:'2020-01-01',warrantyMonths:24},dnes).stav==='propadla');
t('Záruka v Dokladech nabízí měsíce i datum',/zadej počet měsíců NEBO datum konce záruky/.test(rc)&&/r\.warrantyDo = z\.do; delete r\.warrantyMonths;/.test(rc));

console.log('── obchod z notifikace ──');
const ob=R('js/obchody.js'), ib=R('js/inbox.js');
t('platba z notifikace si pamatuje obchodníka z banky',(ib.match(/if \(p\.merchant\) zN\.obchodnik = String\(p\.merchant\)\.slice\(0, 80\);/g)||[]).length===2);
const o={console,Set,String,Math,window:{},parseFloat}; vm.createContext(o);
vm.runInContext(vyber(ob,'obchodNakupy')+'\nfunction _obchNazev(x){return String(x||"").trim()||"?";}',o);
const N=o.obchodNakupy({receipts:[],transactions:[{type:'expense',date:'2026-11-20',name:'Vánoční stromek',amount:1801,zNotifikace:{id:'a',bank:'KB',obchodnik:'ZAHRADNICTVI NOVAK'}},{type:'expense',date:'2026-11-21',name:'Vanocni stromek',amount:500,zNotifikace:{id:'b',bank:'KB'}}]});
t('Obchody v měsíci: obchodník z banky, ne tvůj název transakce',N[0].obchod==='ZAHRADNICTVI NOVAK',N);
t('starší platby bez uloženého obchodníka dál podle názvu',N[1].obchod==='Vanocni stromek',N);

console.log('── srovnání potravin ──');
const ch=R('js/chytre.js');
t('tabulka má záhlaví se jmény obou potravin a čáry mezi řádky',/<thead><tr[^>]*>[\s\S]*?>Údaj<\/th>[\s\S]*?_chE\(A\.nazev\)[\s\S]*?_chE\(B\.nazev\)/.test(ch)&&/border-bottom:1px solid var\(--border\);white-space:nowrap;text-align:right/.test(ch));

console.log('── kalkulačky v okně ──');
const k=R('js/kalkulacky.js');
t('otevřená kalkulačka = okno nad stránkou (pevná pozice, závoj)',/\.kalk-dl\.otevrena\{position:fixed;z-index:450/.test(k)&&/\.kalk-zavoj\{position:fixed;inset:0/.test(k)&&/id="kalkZavoj" class="kalk-zavoj" onclick="kalkZavri\(\)"/.test(k));
t('zavírá ✕ v záhlaví, klepnutí vedle i Esc',/otevrena \? '✕' : '▾'/.test(k)&&/e\.key !== 'Escape'/.test(k)&&/function kalkZavri\(\)/.test(k));
t('na telefonu přes celou obrazovku',/@media\(max-width:640px\)\{\.kalk-dl\.otevrena\{top:0;width:100vw;height:100dvh/.test(k));
console.log(`\n${ok} OK, ${bad} chyb`); if(bad) process.exitCode=1;
