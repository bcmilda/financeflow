// FinanceFlow · smoke test · v13.07 (S31) · Admin Růst, e-mail účtu v activity, kulička u Importu z banky
//  Milan: „nefunguje Růst a nezobrazují se mi e-maily u uživatelů“ · „kulička s počtem nových transakcí u importu z banky“
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const A=R('admin.js','../js/admin.js'), app=R('app.js','../js/app.js'), ui=R('ui.js','../js/ui.js');
const sms=R('sms-import.js','../js/sms-import.js'), ib=R('inbox.js','../js/inbox.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};

console.log('── 📈 Růst čte seznam uživatelů ze stejné proměnné, kterou plní loadUsersList ──');
const rust=A.slice(A.indexOf('async function renderGrowthTab'), A.indexOf('function _buildGrowthHTML'));
const rustKod=rust.split('\n').filter(r=>!/^\s*\/\//.test(r)).join('\n');
t('Růst už nečte window._cachedUsers (na window seznam nikdy nebyl)',!/window\._cachedUsers/.test(rustKod));
t('Růst čte _cachedUsers a případně načte seznam',/if \(!_cachedUsers\.length\) await loadUsersList\(\)/.test(rust)&&/const users = _cachedUsers/.test(rust));
t('loadUsersList plní tutéž proměnnou',/let _cachedUsers = \[\]/.test(A)&&/_cachedUsers = out;/.test(A));

console.log('── ✉️ e-mail účtu ──');
t('trackActivity ukládá e-mail do activity (jen když chybí nebo se změnil)',/if \(user\.email && \(!cur \|\| cur\.email !== user\.email\)\) upd\.email = /.test(app));
t('profil e-mail dál nedostává (B7)',!/profileRef,\s*\{[^}]*email/.test(app));
t('seznam uživatelů bere e-mail z profilu nebo z activity',/email: prof\?\.email \|\| act\?\.email \|\| ''/.test(A));
t('audit plateb: e-mail z profilu nebo z activity, jinak jméno a začátek UID',/const mail = u\.profile\?\.email \|\| u\.activity\?\.email \|\| ''/.test(A)&&/\(bez e-mailu · \$\{kdo\}\)/.test(A));

console.log('── 📱 kulička u Importu z banky ──');
const prvky={};
const mkEl=()=>{const e={deti:[],style:{},appendChild(x){this.deti.push(x);x.rodic=this},querySelector(s){return s==='.notif-badge'?(this.deti.find(d=>d.className==='notif-badge')||null):null},remove(){}};return e;};
const nav=mkEl(); const obal={style:{display:''}};
const odeber=x=>{x.remove=()=>{nav.deti=nav.deti.filter(d=>d!==x)}};
const c={console,Date,Math,JSON,Object,String,Number,parseFloat,Promise,navigator:{onLine:true},
  document:{getElementById:id=>id==='smsImportNavItem'?obal:(prvky[id]||null),
    querySelector:s=>s.indexOf('smsimport')>=0?nav:null,
    createElement:()=>{const e=mkEl();odeber(e);return e;}},
  fetch:async(u)=>{c.stazeno=(c.stazeno||0)+1;return{ok:true,status:200,json:async()=>/inboxZarizeni/.test(u)?{}:c.server}},
  window:{_currentUser:{uid:'U1',getIdToken:async()=>'tok'}},getData:()=>({categories:[],wallets:[],transactions:[],receipts:[]})};
vm.createContext(c);
vm.runInContext(sms.replace(/^function renderSmsImport[\s\S]*$/m,'')+'\n'+ib+'\n;this._setIb=v=>{_inbox=v};this._cas=v=>{_inboxOdznakCas=v};',c);
const now=Date.now();
const n=(a,txt,ms)=>({app:'George',title:'Platba kartou',text:txt,postedAt:ms});
const data={a:n('George','450 Kč SHELL',now-3600e3),b:n('George','450 Kč SHELL',now-3600e3+5000),
  c:n('George','99 Kč LIDL',now-7200e3),d:Object.assign(n('George','10 Kč X',now),{stav:'prijato'})};
t('počet nových: bez zpracovaných, dvojitá notifikace jednou (2)',c.inboxPocetNovych(data)===2,c.inboxPocetNovych(data));
t('prázdný Inbox = 0',c.inboxPocetNovych({})===0&&c.inboxPocetNovych(null)===0);
c._setIb(data); c.inboxOdznak();
let b=nav.deti.find(d=>d.className==='notif-badge');
t('kulička v menu ukazuje 2',b&&b.textContent==='2',b&&b.textContent);
c.inboxOdznak();
t('opakované vykreslení kuličku nezdvojí',nav.deti.filter(d=>d.className==='notif-badge').length===1);
c._setIb({d:data.d}); c.inboxOdznak();
t('vše zpracováno → kulička zmizí',!nav.deti.some(d=>d.className==='notif-badge'));
(async()=>{
  c.server=data; c._cas(0); c.stazeno=0;
  await c.inboxOdznakObnov();
  b=nav.deti.find(d=>d.className==='notif-badge');
  t('obnova stáhne Inbox ze serveru a ukáže počet',c.stazeno>=1&&b&&b.textContent==='2',{st:c.stazeno,b:b&&b.textContent});
  const pred=c.stazeno; await c.inboxOdznakObnov();
  t('do 5 minut znovu nestahuje',c.stazeno===pred);
  obal.style.display='none'; c._cas(0); const pred2=c.stazeno; await c.inboxOdznakObnov();
  t('položka Import z banky skrytá → nic nestahuje',c.stazeno===pred2);
  t('ui.js volá obnovu kuličky po každém překreslení',/inboxOdznakObnov\(\)\.catch/.test(ui));
  console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
})();
