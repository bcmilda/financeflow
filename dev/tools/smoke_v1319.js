// FinanceFlow · smoke test · v13.19 (S31) · přesun zapsaný víckrát → Podezřelé; smazání = obě nohy; Přidat z Doručených jen jednou
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const src=fs.readFileSync(najdi('duplicates.js','../js/duplicates.js'),'utf8'), ib=fs.readFileSync(najdi('inbox.js','../js/inbox.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const S={uiCfg:{},receipts:[],wallets:[{id:'wE',name:'KB Běžný účet EUR',currency:'EUR'},{id:'wK',name:'KB Běžný účet'}],transactions:[]};
const c={S,console,Date,Math,String,Object,Array,Number,Map,Set,JSON,isNaN,parseFloat,RegExp,window:{},document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]},
  fmt:v=>String(v),fmtP:v=>String(v),txCZK:t=>t.amount,getData:()=>S,localStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>1,viewingUid:null,confirm:()=>true,save(){},renderTx(){},showToast(){}};
c.window=c; vm.createContext(c); vm.runInContext(src,c);
const par=(n,d,amt,id)=>[{id:'o'+n,type:'expense',date:d,amount:amt,wallet:'wE',transferId:'T'+n,catId:'transfer',category:'transfer',name:'na účet 43-1/0100 z účtu 2/0100',addedAt:id},
                        {id:'i'+n,type:'income',date:d,amount:amt,wallet:'wK',transferId:'T'+n,catId:'transfer',category:'transfer',name:'na účet 43-1/0100 z účtu 2/0100',addedAt:id}];
S.transactions=[...par(1,'2026-12-10',195.76,1),...par(2,'2026-12-10',195.76,2),...par(3,'2026-12-10',195.76,3),...par(4,'2026-12-11',195.76,4),...par(5,'2026-12-10',100,5),
  {id:'x',type:'expense',date:'2026-12-10',amount:195.76,catId:'c1',name:'Albert'}];
const p=c.dupParyPresuny(S.transactions);
t('3× stejný přesun ve stejný den → 2 podezřelé páry (k prvnímu zápisu)',p.length===2&&p.every(x=>x.type==='presun'&&x.a.id==='o1')&&p.map(x=>x.b.id).join()==='o2,o3',p.map(x=>[x.a.id,x.b.id]));
t('jiný den / jiná částka / obyčejná platba se nehlásí',!p.some(x=>['o4','o5','x'].includes(x.b.id)));
t('důvod jmenuje peněženky a že smazání vezme obě nohy',/z „KB Běžný účet EUR“ do „KB Běžný účet“ zapsaný 3× ve stejný den – smazáním zmizí obě jeho nohy/.test(p[0].reason),p[0].reason);
t('zahrnuto ve všech podezřelých (dupPary)',c.dupPary(S.transactions).filter(x=>x.type==='presun').length===2);
c.dupDelete('o3');
t('smazání podezřelého přesunu smaže obě nohy',!S.transactions.some(x=>x.transferId==='T3')&&S.transactions.some(x=>x.transferId==='T2'));
c.dupIgnore('o1','o2');
t('„Není duplikát“ platí i pro přesuny',c.dupParyPresuny(S.transactions).length===0);
console.log('── Doručené: Přidat jen jednou ──');
t('zámek na položku + tlačítko ⏳ během čekání na kurz ČNB',/const _inboxBezi = new Set\(\);\nasync function inboxPrijmout\(id\) \{\n  if \(_inboxBezi\.has\(id\)\) return;/.test(ib)&&/'⏳ Přidávám…'/.test(ib)&&/finally \{ _inboxBezi\.delete\(id\);/.test(ib));
t('už přijatá platba se znovu nepřidá',/if \(x\.stav === 'prijato'\) \{ if \(typeof showToast === 'function'\) showToast\('Tahle platba už je v Transakcích'\); return; \}/.test(ib));
console.log('── Úprava přesunu (příčina: každé Uložit = nový pár) ──');
{ const deb=fs.readFileSync(najdi('debts.js','../js/debts.js'),'utf8'), ui=fs.readFileSync(najdi('ui.js','../js/ui.js'),'utf8');
  t('Uložit upraveného přesunu opraví oba řádky na místě (žádný nový pár)',/const _pred=eid\?S\.transactions\.find\(x=>x\.id==eid\):null;\n    if\(_pred&&_pred\.transferId\)\{/.test(deb)&&/Object\.assign\(_o,spol,\{amount:amt,amt,wallet:from\}\)/.test(deb)&&/Object\.assign\(_i,spol,\{amount:inAmt,amt:inAmt,wallet:to\}\)/.test(deb));
  t('úprava jiné transakce na přesun ji nahradí',/if\(_pred\) S\.transactions=S\.transactions\.filter\(x=>x!==_pred\);/.test(deb));
  t('strana přesunu změněná na příjem/výdaj → druhá strana zmizí',/window\._txZrusPresun=/.test(deb)&&/delete t\.transferId;/.test(deb));
  t('okno úpravy otevře stranu přesunu rovnou jako ↔️ Přesun s oběma peněženkami',/\} else if\(t\.transferId && !t\.poplatekK && typeof setTransferMode==='function'\)\{/.test(ui)&&/_transferMode='wallets'; setTxType\('transfer'\); setTransferMode\('wallets'\);/.test(ui)); }
console.log('── Doručené: kopie už přidané notifikace ──');
{ const fn=ib.slice(ib.indexOf('function inboxUzPridana'),ib.indexOf('window.inboxUzPridana'));
  const d={Math,Object,_inbox:{a:{pkg:'kb',postedAt:1000,stav:'prijato',amt:8},b:{pkg:'kb',postedAt:1000+5*60000,amt:8},c:{pkg:'kb',postedAt:1000+30*60000,amt:8},e:{pkg:'kb',postedAt:1000+60000,amt:9}},
    INBOX_DUP_MS:10*60000,inboxRozpoznej:y=>({type:'income',amount:y.amt})};
  vm.createContext(d); vm.runInContext(fn+';this.f=inboxUzPridana;',d);
  t('stejná platba poslaná znovu do 10 min → pozná přidanou',(d.f('b',d._inbox.b,{type:'income',amount:8})||{}).id==='a');
  t('pozdější (30 min) nebo jiná částka → nová platba',!d.f('c',d._inbox.c,{type:'income',amount:8})&&!d.f('e',d._inbox.e,{type:'income',amount:9}));
  t('po načtení se kopie rovnou označí jako duplikát',/if \(j\) _inboxStav\(id, \{ stav: 'duplikat', duplikatK: j\.id \}\)/.test(ib));
  t('⏳ Přidávám… až po 0,4 s',/setTimeout\(\(\) => \{ if \(_btn\.isConnected\) \{ _btn\.disabled = true; _btn\.textContent = '⏳ Přidávám…'; \} \}, 400\)/.test(ib)); }
//  funkčně: dvě rychlá klepnutí, druhé během čekání → jeden zápis
{ const pr=ib.slice(ib.indexOf('const _inboxBezi = new Set();'),ib.indexOf('async function _inboxPrijmoutJednou'));
  const d={Set,String,document:{querySelector:()=>null},n:0,_inboxPrijmoutJednou:async()=>{d.n++;await new Promise(r=>setTimeout(r,30));}};
  vm.createContext(d); vm.runInContext(pr+';this.f=inboxPrijmout;',d);
  Promise.all([d.f('a'),d.f('a'),d.f('a')]).then(()=>{ t('3 klepnutí za sebou → 1 zpracování',d.n===1,d.n);
    console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1); }); }
