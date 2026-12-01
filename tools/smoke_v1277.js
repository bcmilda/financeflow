// FinanceFlow · smoke test · v12.77 · Sjednocení názvů obchodů + srozumitelná hláška o neuložené účtence
//  Milan: „stejné obchody se liší v názvu, tím vytvářejí jiný obchod a przní statistiky; opravuji to přepisem ručně“
//         „co má znamenat ‚Rozdělaná účtenka ze skenu není uložená‘? Jak může být stará účtenka rozdělaná?“
const fs=require('fs'),path=require('path'),vm=require('vm');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const R=fs.readFileSync(path.join(__dirname,'../js/receipts.js'),'utf8'), E=fs.readFileSync(path.join(__dirname,'../js/ean-sken.js'),'utf8');
const vyber=(src,n)=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('chybí '+n);let d=0,k=src.indexOf('{',i);for(;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)break;}}return src.slice(i,k+1);};
const konst=(src,n)=>{const i=src.indexOf('const '+n+' ');const k=src.indexOf(';\n',i);return src.slice(i,k+1);};
const c={S:{uiCfg:{},receipts:[]},window:{},console,Set,Map,Object,Array,String,JSON,saved:0};
c.save=()=>{c.saved++};c.showToast=m=>{c.toast=m};c.normName=x=>String(x||'').toLowerCase();c.normKey=c.normName;
vm.createContext(c);
vm.runInContext([konst(R,'RCPT_OBCH_SLOVA'),...['rcptObchodKlic','rcptObchodAliasy','normalizeStoreName','_rcptObchTokeny','rcptObchodyPrehled','rcptObchodyNavrhy','_rcptObchMuze','rcptObchodSlouc','rcptObchodZrus','rcptObchodSlouceniHTML','rcptObchodyNaseptavac'].map(n=>vyber(R,n)),vyber(E,'eanAliasKlic')].join('\n'),c);
c.renderUctenky=()=>{};
const r=(store,date)=>({store,date,total:100,items:[{name:'X'}]});
c.S.receipts=[r('Nakupní Centrum Řeznictví Groh Lubomír','2026-09-29'),r('Nakupní Centrum Řeznictví Groh Lubomír','2026-10-06'),r('Řeznictví Groh Lubomír','2026-10-20'),
  r('Kaufland Česká republika v.o.s.','2026-10-01'),r('KAUFLAND','2026-10-02'),r('Pekárna U Mlýna','2026-10-03'),r('Lékárna Dr. Max','2026-10-04'),r('Dr. Max lékárna','2026-10-05'),r('Potraviny Novák','2026-10-07'),r('Potraviny Dvořák','2026-10-08')];

console.log('── návrhy podobných názvů ──');
const N=c.rcptObchodyNavrhy(c.S), jm=N.map(g=>g.map(o=>o.zakl).sort().join(' + '));
t('Řeznictví Groh: obě varianty v jednom návrhu',jm.includes('Nakupní Centrum Řeznictví Groh Lubomír + Řeznictví Groh Lubomír'),jm);
t('Dr. Max lékárna / Lékárna Dr. Max navrženo',jm.some(x=>/Dr\. Max lékárna/.test(x)&&/Lékárna Dr\. Max/.test(x)),jm);
t('NEGATIVNÍ: „Potraviny Novák“ a „Potraviny Dvořák“ se nenavrhují (shoda jen v obecném slově)',!jm.some(x=>/Novák/.test(x)&&/Dvořák/.test(x)),jm);
t('Kaufland se nenavrhuje – už ho sjednocují pevná pravidla',!jm.some(x=>/aufland/i.test(x)),jm);

console.log('── sloučení ──');
const k0=c.eanAliasKlic('Řeznictví Groh Lubomír','vepr kyta'), k1=c.eanAliasKlic('Nakupní Centrum Řeznictví Groh Lubomír','vepr kyta');
const g=N.find(g=>g.some(o=>/Groh/.test(o.zakl)));
t('sloučení uloží alias',c.rcptObchodSlouc(g.map(o=>o.klic),'Řeznictví Groh')&&c.saved===1);
t('obě varianty se teď počítají jako „Řeznictví Groh“',c.normalizeStoreName('Nakupní Centrum Řeznictví Groh Lubomír')==='Řeznictví Groh'&&c.normalizeStoreName('Řeznictví Groh Lubomír')==='Řeznictví Groh');
t('statistika obchodů: Groh = 1 obchod se 3 účtenkami',(()=>{const s={};c.S.receipts.forEach(x=>{const k=c.normalizeStoreName(x.store);s[k]=(s[k]||0)+1});return s['Řeznictví Groh']===3&&!s['Nakupní Centrum Řeznictví Groh Lubomír'];})());
t('účtenky se nepřepsaly (r.store zůstal)',c.S.receipts[0].store==='Nakupní Centrum Řeznictví Groh Lubomír');
t('klíč čárových kódů se sloučením NEZMĚNIL (sdílí ho komunita)',c.eanAliasKlic('Řeznictví Groh Lubomír','vepr kyta')===k0&&c.eanAliasKlic('Nakupní Centrum Řeznictví Groh Lubomír','vepr kyta')===k1&&k0!==k1);
t('návrh Groh zmizel (už sloučeno)',!c.rcptObchodyNavrhy(c.S).some(g=>g.some(o=>/Groh/.test(o.zakl))));
t('našeptávač obchodu nabídne jednotný název',c.rcptObchodyNaseptavac(c.S).includes('Řeznictví Groh')&&!c.rcptObchodyNaseptavac(c.S).includes('Řeznictví Groh Lubomír'),c.rcptObchodyNaseptavac(c.S));
c.rcptObchodSlouc([c.rcptObchodKlic('Pekárna U Mlýna')],'Groh a pekárna');
c.rcptObchodSlouc([c.rcptObchodKlic('Řeznictví Groh')],'Groh – maso');
t('přejmenování jednotného názvu přenese i dřív sloučené varianty',c.normalizeStoreName('Řeznictví Groh Lubomír')==='Groh – maso'&&c.normalizeStoreName('Nakupní Centrum Řeznictví Groh Lubomír')==='Groh – maso',[c.normalizeStoreName('Řeznictví Groh Lubomír')]);

console.log('── vrácení a odmítnutí ──');
c.rcptObchodZrus(c.rcptObchodKlic('Řeznictví Groh Lubomír'));
t('✕ vrátí jednu variantu jako samostatný obchod, ostatní zůstanou sloučené',c.normalizeStoreName('Řeznictví Groh Lubomír')==='Řeznictví Groh Lubomír'&&c.normalizeStoreName('Nakupní Centrum Řeznictví Groh Lubomír')==='Groh – maso');
const h=c.rcptObchodSlouceniHTML(c.S);
t('karta: návrhy, ruční sloučení, seznam sloučených s ✕',/Sjednocení názvů obchodů/.test(h)&&/rcptObchodRucne\(\)/.test(h)&&/rcptObchodZrus\(/.test(h)&&/Nejsou stejné/.test(h));
c.S.uiCfg.obchodNeslucovat=[c.rcptObchodyNavrhy(c.S).find(g=>g.some(o=>/Max/.test(o.zakl))).map(o=>o.klic).sort().join('|')];
t('„Nejsou stejné“ – návrh se už neukáže',!c.rcptObchodyNavrhy(c.S).some(g=>g.some(o=>/Max/.test(o.zakl))));
c.window.viewingUid=1; vm.runInContext('var viewingUid=1',c);
t('při prohlížení cizího účtu se nic neslučuje',c.rcptObchodSlouc(['x'],'Y')===false);

console.log('── Historie a hláška ──');
t('filtr Historie podle sjednoceného názvu (přesná shoda)',/storeNames = \[\.\.\.new Set\(sorted\.map\(r=>normalizeStoreName\(r\.store\)\)/.test(R)&&/store === storeFilter/.test(R)&&/data-store="\$\{escHtml\(normalizeStoreName\(r\.store\)\.toLowerCase\(\)\)\}"/.test(R));
t('hláška říká, že jde o NOVOU neuloženou účtenku v Skenovat, a Zrušit tam přepne',/rozpracovanou NOVOU účtenku/.test(R)&&/switchUctenkyTab\('scan'/.test(R)&&!/Rozdělaná účtenka ze skenu/.test(R));
t('karta je v záložce 🏪 Obchody',/html \+= rcptObchodSlouceniHTML\(S\);/.test(R));
console.log(`\n${ok} OK, ${bad} chyb`); if(bad) process.exitCode=1;
