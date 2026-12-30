// FinanceFlow · smoke test · v13.15 (S31) · TODO-419 🏷️ pojmenované účty protistrany
//  Číslo účtu → jméno (S.uiCfg.ucetJmena): normalizace, hledání v textu, zobrazení, přejmenování transakcí,
//  Doručené (název z notifikace, protiúčet u transakce) a import CSV (sloupec protiúčtu + kód banky).
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const hp=R('helpers.js','../js/helpers.js'), ui=R('ui.js','../js/ui.js'), ib=R('inbox.js','../js/inbox.js'), imp=R('import.js','../js/import.js'),
  db=R('debts.js','../js/debts.js'), html=R('app.html','../app.html');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const pick=(src,n)=>{const a=src.indexOf('function '+n+'(');if(a<0)throw new Error('chybí '+n);let d=0,j=src.indexOf('{',a);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(a,k+1)}}};
const blok=hp.slice(hp.indexOf('const FF_UCET_RE'),hp.indexOf("if (typeof window !== 'undefined') Object.assign(window, { ucetNorm"));
const S={uiCfg:{},transactions:[]};
const c={window:{},S,Object,String,Array,JSON,console,saved:0,save(){c.saved++},showToast(){},prompt:()=>c.odpoved,confirm:()=>c.ano,viewingUid:null};
vm.createContext(c); vm.runInContext(blok,c);

console.log('── normalizace a hledání v textu ──');
t('bez mezer a úvodních nul',c.ucetNorm('000035-0004567890/0100')==='35-4567890/0100'&&c.ucetNorm(' 1234567890 / 0800 ')==='1234567890/0800'&&c.ucetNorm('000000-0123456789/0300')==='123456789/0300');
t('nesmysl → prázdné',c.ucetNorm('Albert')===''&&c.ucetNorm('35-4567890')==='');
const n=c.ucetyVTextu('Převod 35-4567890/0100, Nájem 12/2026, sezóna 2024/2025, 19-123/0100 a znovu 000035-4567890/0100');
t('najde účty, datum 12/2026 ani 2024/2025 za účet nepovažuje, bez opakování',JSON.stringify(n.map(x=>x.cislo))==='["35-4567890/0100","19-123/0100"]',n);

console.log('── zobrazení ──');
S.uiCfg.ucetJmena={'35-4567890/0100':'Plyn innogy','1234567890/0800':'Jana'};
t('„Převod na účet …“ → jen jméno',c.ucetZobraz('Převod na účet 35-4567890/0100')==='Plyn innogy');
t('„Platba z účtu …“ i „Příchozí platba z účtu …“ → jméno',c.ucetZobraz('Platba z účtu 1234567890/0800')==='Jana'&&c.ucetZobraz('Příchozí platba z účtu 1234567890/0800')==='Jana');
t('číslo uvnitř textu → nahradí jen číslo',c.ucetZobraz('Platba z účtu 1234567890/0800 za oběd')==='Platba z účtu Jana za oběd');
t('nepojmenovaný účet a běžný text beze změny',c.ucetZobraz('Převod na účet 99-111111/0100')==='Převod na účet 99-111111/0100'&&c.ucetZobraz('Albert')==='Albert'&&c.ucetZobraz(null)==='');

console.log('── pojmenovat + přejmenovat transakce ──');
S.uiCfg={}; S.transactions=[{id:1,name:'Převod na účet 35-4567890/0100'},{id:2,name:'Albert'},{id:3,name:'Platba 000035-4567890/0100 záloha'}];
c.odpoved='Plyn <b>innogy</b>'; c.ano=true; c.ucetPojmenuj('35-4567890/0100');
t('uloženo bez HTML do S.uiCfg.ucetJmena',S.uiCfg.ucetJmena['35-4567890/0100']==='Plyn innogy',S.uiCfg);
t('transakce s číslem přejmenované, číslo uložené v protiucet',S.transactions[0].name==='Plyn innogy'&&S.transactions[0].protiucet==='35-4567890/0100'&&S.transactions[2].name==='Platba Plyn innogy záloha',S.transactions);
t('ostatní transakce beze změny',S.transactions[1].name==='Albert'&&!S.transactions[1].protiucet);
c.odpoved='Innogy plyn'; c.ucetPojmenuj('35-4567890/0100');
t('změna jména → i u už přejmenovaných (podle protiucet)',S.transactions[0].name==='Innogy plyn'&&S.transactions[2].name==='Platba Innogy plyn záloha',S.transactions);
c.ano=false; S.transactions.push({id:4,name:'Převod na účet 35-4567890/0100'}); c.odpoved='Plyn'; c.ucetPojmenuj('35-4567890/0100');
t('„Ne“ u přejmenování → jméno účtu změněné, transakce ne',S.uiCfg.ucetJmena['35-4567890/0100']==='Plyn'&&S.transactions[3].name==='Převod na účet 35-4567890/0100');
c.odpoved=''; c.ucetPojmenuj('35-4567890/0100');
t('prázdné jméno = zrušit',!('35-4567890/0100' in S.uiCfg.ucetJmena));
c.odpoved=null; const pred=JSON.stringify(S); c.ucetPojmenuj('1234567890/0800');
t('Zrušit v okně = nic se nezmění',JSON.stringify(S)===pred);
c.viewingUid='cizi'; c.odpoved='X'; c.ucetPojmenuj('1234567890/0800');
t('cizí data (viewingUid) se nemění',!(S.uiCfg.ucetJmena||{})['1234567890/0800']); c.viewingUid=null;

console.log('── kde se to ukazuje ──');
t('Transakce: buildTxRow zobrazí jméno (data beze změny)',/function buildTxRow\(t, D, ro, dupMap=\{\}, samostatne=false\) \{\n[^\n]*\n  if \(t && t\.name && typeof ucetZobraz === 'function'\) \{ const _un = ucetZobraz\(t\.name\); if \(_un !== t\.name\) t = Object\.assign\(\{\}, t, \{ name: _un \}\)/.test(ui));
t('Dashboard Poslední transakce: jméno účtu a escapovaný název',/<div class="tx-name">\$\{escHtml\(typeof ucetZobraz==='function'\?ucetZobraz\(t\.name\):t\.name\)\}<\/div>/.test(ui));
t('okno transakce: box 🏷️ pod Názvem, plní se při úpravě, nové transakci i psaní',/<div id="txUcetBox" style="display:none"><\/div>/.test(html)&&/txShowNameSuggest\(this\.value\);if\(typeof txUcetBoxRender==='function'\)txUcetBoxRender\(\)/.test(html)
  &&/window\._txUcetProti = t\.protiucet \|\| '';/.test(ui)&&/window\._txUcetProti = ''; if \(typeof txUcetBoxRender === 'function'\) txUcetBoxRender\(\);/.test(db));

console.log('── okno transakce (box) ──');
{ const els={txUcetBox:{innerHTML:'',style:{}},txName:{value:'Převod na účet 35-4567890/0100'},txNote:{value:''}};
  const d={window:{_txUcetProti:''},S,Object,String,Array,document:{getElementById:id=>els[id]||null},escHtml:s=>String(s),ffJsArg:s=>String(s)};
  vm.createContext(d); vm.runInContext(blok+'\n'+pick(ui,'txUcetBoxRender'),d);
  S.uiCfg.ucetJmena={};
  d.txUcetBoxRender(); t('nepojmenovaný účet → „🏷️ Pojmenovat účet“',/🏦 35-4567890\/0100 · 🏷️ Pojmenovat účet/.test(els.txUcetBox.innerHTML)&&els.txUcetBox.style.display==='',els.txUcetBox.innerHTML);
  S.uiCfg.ucetJmena={'35-4567890/0100':'Plyn'}; d.txUcetBoxRender(); t('pojmenovaný → „= Plyn ✎“',/= <b>Plyn<\/b> ✎/.test(els.txUcetBox.innerHTML));
  els.txName.value='Albert'; d.txUcetBoxRender(); t('bez čísla účtu → box skrytý',els.txUcetBox.innerHTML===''&&els.txUcetBox.style.display==='none');
  d.window._txUcetProti='1234567890/0800'; d.txUcetBoxRender(); t('uložený protiúčet transakce se ukáže i bez čísla v názvu',/1234567890\/0800/.test(els.txUcetBox.innerHTML)); }

console.log('── Doručené (notifikace z banky) ──');
t('název z notifikace přes ucetZobraz',/const _ob = inboxObchodnik\(p\.merchant\), _obJ = typeof ucetZobraz === 'function' \? ucetZobraz\(_ob\) : _ob;/.test(ib));
t('transakce i přesun z notifikace si nesou protiucet',(ib.match(/\.protiucet = ucetNorm\(_pu\.slice\(5\)\)/g)||[]).length===2);
t('karta v Doručených: 🏦 číslo · 🏷️ Pojmenovat účet; seznam 🏷️ Pojmenované účty s ✎ a ➕',/onclick="inboxUcetPojmenuj\('\$\{esc\(_c\)\}'\)">🏦/.test(ib)&&/🏷️ Pojmenované účty \(\$\{jm\.length\}\)/.test(ib)&&/onclick="inboxUcetPojmenuj\(''\)">➕ Pojmenovat účet/.test(ib));
t('Zapamatované: u účtu i jméno v závorce',/return j \? t \+ ' \(' \+ j \+ '\)' : t;/.test(ib));

console.log('── import CSV výpisu ──');
{ const e={S,Object,String,Array,Math,isNaN,parseFloat,JSON,getData:()=>({categories:[],wallets:[]}),getWallets:()=>[],getPayTypes:()=>[],parseTags:s=>[s]};
  vm.createContext(e); vm.runInContext(blok+'\n'+['mapImportRows','importCislo','_importNorm','importNajdiPenezenku','importNajdiTypPlatby','parseImportDate'].map(n=>pick(imp,n)).join('\n'),e);
  S.uiCfg.ucetJmena={'35-4567890/0100':'Plyn innogy'};
  const fio=[['ID pohybu','Datum','Objem','Měna','Protiúčet','Název protiúčtu','Kód banky','Zpráva pro příjemce','Typ'],
    ['1','01.12.2026','-1010','CZK','000035-0004567890','','0100','','Bezhotovostní platba'],
    ['2','02.12.2026','500','CZK','2900123456','Jana Nováková','2010','oběd',''],
    ['3','03.12.2026','-99','CZK','','','','','Platba kartou']];
  const r=e.mapImportRows(fio,'fio');
  t('Fio: protiúčet + kód banky → pojmenovaný účet dá jméno',r[0]&&r[0].name==='Plyn innogy'&&r[0].protiucet==='35-4567890/0100',r[0]);
  t('Fio: nepojmenovaný účet → číslo uložené, název z banky zůstane',r[1]&&r[1].protiucet==='2900123456/2010'&&r[1].name==='Jana Nováková',r[1]);
  t('platba kartou bez účtu → beze změny',r[2]&&!r[2].protiucet&&r[2].name==='Výdaj',r[2]);
  const kb=[['Datum provedeni','Castka','Protiucet/Kod banky','Nazev protiuctu','Popis pro me'],['05.12.2026','-200','35-4567890/0100','','']];
  const k=e.mapImportRows(kb,'kb');
  t('KB: „Protiucet/Kod banky“ v jednom sloupci',k[0]&&k[0].protiucet==='35-4567890/0100'&&k[0].name==='Plyn innogy',k[0]);
  const tpl=[['Datum','Částka','Název','Číslo účtu'],['06.12.2026','-50','Káva','35-4567890/0100']];
  t('naše šablona se nemění',(e.mapImportRows(tpl,'template')[0]||{}).name==='Káva');
  t('protiucet jde do transakce',/\.\.\.\(r\.protiucet \? \{ protiucet: r\.protiucet \} : \{\}\),   \/\/ v13\.15/.test(imp)); }

console.log('── A13 · administrační modul jen adminovi (TODO-422) ──');
{ const sp=R('spolecne.js','../js/spolecne.js'), ad=R('admin.js','../js/admin.js'), sh=R('share.js','../js/share.js');
  const bezne=['isAdmin','checkAdminNav','syncKwOverrides','publishCommunityStats','renderKomunita','_renderKomunitaImpl','switchKomunitaTab','parseTags','getAllTags',
    'tagsInputHandler','updateTagsPreview','tagsKeyHandler','tagsDalsi','renderTagy','filterByTag','toggleAdvFilter','clearTxFilters','calcOECD','updateHouseholdEquiv',
    'calcDataCompleteness','openSplitModal','buildSplitRow','splitAddItem','saveSplit','deleteSplitChild','zrusitRozdeleni','splitSyncDeti','toggleSplitChildren'];
  const def=(src,n)=>new RegExp('^(async )?function '+n+'\\(','m').test(src);
  t('běžné funkce jsou v spolecne.js',bezne.every(n=>def(sp,n)),bezne.filter(n=>!def(sp,n)));
  t('…a v admin.js už nejsou (žádná dvojí definice)',bezne.every(n=>!def(ad,n))&&!/^const (ADMIN_UIDS|COMMUNITY_MONTH_KEY|_csuExpanded)\b/m.test(ad),bezne.filter(n=>def(ad,n)));
  t('app.html: spolecne.js se načítá, admin.js ne – jen adresa v <meta> pro líné načtení',/<script src="js\/spolecne\.js\?v=[0-9a-f]{16}"/.test(html)&&!/<script src="js\/admin\.js/.test(html)&&/<meta name="ff-admin-src" content="js\/admin\.js\?v=[0-9a-f]{16}">/.test(html));
  t('admin si modul stáhne po přihlášení (checkAdminNav), stránka Admin a Poznámky k vydání ho dotáhnou',/if \(admin\) ffNactiAdmin\(\)\.catch/.test(sp)
    &&/if\(curPage==='admin'\)\{ if\(typeof renderAdmin==='function'\) renderAdmin\(\); else if\(typeof ffNactiAdmin==='function'\) ffNactiAdmin\(\)\.then/.test(ui)
    &&/ffNactiAdmin\(\)\.then\(\(\) => \{ renderReleaseNotes\(\); renderReleaseNotes\._zkouseno = false; \}\)/.test(sh));
  //  ffNactiAdmin: jeden <script>, sdílený slib, při chybě jde znovu
  const els=[]; const dd={document:{querySelector:()=>({getAttribute:()=>'js/admin.js?v=abc'}),createElement:()=>{const s={remove(){}};els.push(s);return s;},head:{appendChild(){}}},Promise};
  vm.createContext(dd); vm.runInContext(pick(sp,'ffNactiAdmin').replace('function ffNactiAdmin','var _ffAdminSlib=null;function ffNactiAdmin'),dd);
  const p1=dd.ffNactiAdmin(), p2=dd.ffNactiAdmin();
  t('ffNactiAdmin: adresa z <meta>, jeden <script> i při dvou voláních',els.length===1&&els[0].src==='js/admin.js?v=abc'&&p1===p2);
  els[0].onerror(); p1.catch(()=>{}); dd.ffNactiAdmin().catch(()=>{});
  t('ffNactiAdmin: po chybě sítě zkusí znovu',els.length===2); }

console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1);
