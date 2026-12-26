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
t('zámek na položku + tlačítko ⏳ během čekání na kurz ČNB',/const _inboxBezi = new Set\(\);\nasync function inboxPrijmout\(id\) \{\n  if \(_inboxBezi\.has\(id\)\) return;/.test(ib)&&/_btn\.textContent = '⏳ Přidávám…'/.test(ib)&&/finally \{ _inboxBezi\.delete\(id\);/.test(ib));
t('už přijatá platba se znovu nepřidá',/if \(x\.stav === 'prijato'\) \{ if \(typeof showToast === 'function'\) showToast\('Tahle platba už je v Transakcích'\); return; \}/.test(ib));
//  funkčně: dvě rychlá klepnutí, druhé během čekání → jeden zápis
{ const pr=ib.slice(ib.indexOf('const _inboxBezi = new Set();'),ib.indexOf('async function _inboxPrijmoutJednou'));
  const d={Set,String,document:{querySelector:()=>null},n:0,_inboxPrijmoutJednou:async()=>{d.n++;await new Promise(r=>setTimeout(r,30));}};
  vm.createContext(d); vm.runInContext(pr+';this.f=inboxPrijmout;',d);
  Promise.all([d.f('a'),d.f('a'),d.f('a')]).then(()=>{ t('3 klepnutí za sebou → 1 zpracování',d.n===1,d.n);
    console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1); }); }
