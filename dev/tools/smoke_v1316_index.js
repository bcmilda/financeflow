// FinanceFlow · smoke test · v13.16 (S31) · TODO-420 index transakcí (audit A4)
//  getTx a getActual s indexem musí vracet PŘESNĚ totéž co původní verze (v13.15): stejné transakce ve stejném
//  pořadí a stejný součet na korunu i haléř – přes všechny měsíce, kategorie, podkategorie a typy, s rozdělenými
//  platbami, přesuny, vyrovnáním, cizí měnou, neplatným datem a mezními měsíci (−1, 12, '3').
//  Plus platnost indexu: push, změna data na místě + ffTxIndexZrus, nové pole.
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const hp=fs.readFileSync(najdi('helpers.js','../js/helpers.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
//  původní verze (v13.15) – doslova
const PUVODNI=`
const getTx0=(m,y,data)=>{const D=data||getData();return(D.transactions||[]).filter(t=>{const d=new Date(t.date);return d.getMonth()===(m!==undefined?m:S.curMonth)&&d.getFullYear()===(y!==undefined?y:S.curYear);});};
const getActual0=(catId,sub,m,y,data,type)=>{
  type = type || 'expense';
  const D=data||getData();
  const txs=D.transactions||[];
  const splitIdsWithChildren=new Set(txs.filter(t=>t.splitId&&t.splitParent).map(t=>t.splitId).filter(sid=>txs.some(c=>c.splitId===sid&&!c.splitParent)));
  const askedForTransferCat=!!(window._transferCatIds&&window._transferCatIds.has(catId));
  return txs.filter(t=>t.type===type&&!t.isBalancing&&t.catId===catId&&(!sub||t.subcat===sub)).filter(t=>askedForTransferCat||!isTransferTx(t)).filter(t=>{const d=new Date(t.date);return d.getMonth()===m&&d.getFullYear()===y;}).filter(t=>!(t.splitId&&t.splitParent&&splitIdsWithChildren.has(t.splitId))).reduce((a,t)=>a+txCZK(t,D),0);};
this.getTx0=getTx0; this.getActual0=getActual0;`;
const vyrez=(od,po)=>{const a=hp.indexOf(od);const b=hp.indexOf(po,a);if(a<0||b<0)throw new Error('chybí '+od);return hp.slice(a,b);};
const NOVE=vyrez('let _ffMesIdx = new WeakMap()','// FIX-069')
  +vyrez('const isTransferTx=','// v8.58')+vyrez('const txCZK=(t,data)=>{','window.txCZK=txCZK;')
  +vyrez('const getActual=(catId,sub,m,y,data,type)=>{','// ══════════════════════════════════════════════════════\n//  v8.73')
  +'\nthis.getTx=getTx;this.getActual=getActual;this.ffTxIndexZrus=ffTxIndexZrus;this.isTransferTx=isTransferTx;this.txCZK=txCZK;';
//  data: 8 let, ~4 000 transakcí, kategorie se subkategoriemi, EUR peněženka
const cats=[{id:'c1',type:'expense',subs:['a','b']},{id:'c2',type:'expense',subs:[]},{id:'c3',type:'income',subs:['x']},{id:'cT',type:'transfer'},{id:'c4',type:'both',subs:['q']}];
const W=[{id:'w1',currency:'CZK'},{id:'wE',currency:'EUR'}];
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const txs=[];let id=1;
for(let y=2019;y<=2026;y++)for(let m=0;m<12;m++)for(let k=0;k<42;k++){
  const c=cats[Math.floor(rnd()*cats.length)], d=1+Math.floor(rnd()*28);
  const tx={id:id++,date:`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,type:c.type==='income'?'income':(c.type==='both'&&rnd()<.5?'income':'expense'),
    catId:c.id,amount:Math.round(rnd()*500000)/100,wallet:rnd()<.15?'wE':'w1'};
  if(c.subs&&c.subs.length&&rnd()<.6)tx.subcat=c.subs[Math.floor(rnd()*c.subs.length)];
  if(rnd()<.04)tx.isBalancing=true; if(rnd()<.05)tx.transferId='tr'+id; if(rnd()<.1)tx.amtCZK=Math.round(rnd()*9e5)/100;
  txs.push(tx);
  if(rnd()<.03){ const sid='s'+id; tx.splitId=sid; tx.splitParent=true; txs.push({id:id++,date:tx.date,type:tx.type,catId:'c2',amount:tx.amount/2,splitId:sid,splitParent:false},{id:id++,date:tx.date,type:tx.type,catId:'c1',subcat:'a',amount:tx.amount/2,splitId:sid,splitParent:false}); }
  if(rnd()<.01){ tx.splitId='osam'+id; tx.splitParent=true; }   // rozdělená bez částí → počítá se
}
txs.push({id:id++,date:'nesmysl',type:'expense',catId:'c1',amount:5},{id:id++,date:'',type:'expense',catId:'c1',amount:7},{id:id++,date:'2026-12-31T23:30:00',type:'expense',catId:'c1',amount:9});
const S={curMonth:10,curYear:2026,transactions:txs,categories:cats,wallets:W};
const ctx={S,window:{_transferCatIds:new Set(['cT'])},getData:()=>S,toCZK:(a,c)=>a*25.3,setTimeout:(f)=>{ctx._cas=f;return 1;},Map,Set,WeakMap,Number,Date,Math,String,Object,Array,isFinite};
vm.createContext(ctx);vm.runInContext(NOVE,ctx);vm.runInContext(PUVODNI,ctx);
console.log('── shoda s původní verzí (8 let, '+txs.length+' transakcí, TZ '+(process.env.TZ||'systém')+') ──');
let rozdTx=[],rozdA=[],nA=0;
const mesice=[];for(let y=2018;y<=2027;y++)for(let m=0;m<12;m++)mesice.push([m,y]);
for(const [m,y] of mesice){
  const a=ctx.getTx0(m,y).map(t=>t.id).join(','), b=ctx.getTx(m,y).map(t=>t.id).join(',');
  if(a!==b)rozdTx.push([m,y]);
  for(const c of cats)for(const sub of [null,...(c.subs||[]),'neni'])for(const typ of [undefined,'expense','income']){
    nA++; const x=ctx.getActual0(c.id,sub,m,y,undefined,typ), z=ctx.getActual(c.id,sub,m,y,undefined,typ);
    if(!Object.is(x,z))rozdA.push([c.id,sub,m,y,typ,x,z]);
  }
}
t('getTx: '+mesice.length+' měsíců – stejné transakce ve stejném pořadí',!rozdTx.length,rozdTx.slice(0,5));
t('getActual: '+nA+' kombinací – stejný součet do haléře (Object.is)',!rozdA.length,rozdA.slice(0,5));
t('getTx bez argumentů = zobrazený měsíc',ctx.getTx().map(t=>t.id).join()===ctx.getTx0().map(t=>t.id).join());
const mezni=[[-1,2026],[12,2026],['3',2026],[3,'2026'],[NaN,2026],[3.5,2026],[null,2026]];
t('mezní měsíce (−1, 12, „3“, NaN, 3,5, null) jako dřív',mezni.every(([m,y])=>ctx.getTx(m,y).length===ctx.getTx0(m,y).length&&ctx.getActual('c1',null,m,y)===ctx.getActual0('c1',null,m,y)),mezni.map(([m,y])=>[ctx.getTx(m,y).length,ctx.getTx0(m,y).length]));
t('cizí data (partner D) jiným polem',(()=>{const P={transactions:txs.slice(0,300),wallets:W};return ctx.getActual('c1',null,0,2019,P)===ctx.getActual0('c1',null,0,2019,P)&&ctx.getTx(0,2019,P).length===ctx.getTx0(0,2019,P).length;})());
console.log('── platnost indexu ──');
const r=ctx.getTx(10,2026); r.length=0; t('getTx vrací kopii (úprava výsledku index nerozbije)',ctx.getTx(10,2026).length===ctx.getTx0(10,2026).length);
txs.push({id:id++,date:'2026-11-05',type:'expense',catId:'c2',amount:1234});
t('přidaná transakce (push) se hned projeví',ctx.getActual('c2',null,10,2026)===ctx.getActual0('c2',null,10,2026));
const pos=txs.find(x=>x.date.startsWith('2026-11')&&x.catId==='c2'&&!x.splitId&&!x.transferId&&!x.isBalancing&&x.type==='expense'); pos.date='2026-10-15';
ctx.ffTxIndexZrus();
t('změna data na místě + ffTxIndexZrus (save / renderPage) → přesun mezi měsíci',ctx.getActual('c2',null,10,2026)===ctx.getActual0('c2',null,10,2026)&&ctx.getActual('c2',null,9,2026)===ctx.getActual0('c2',null,9,2026));
S.transactions=txs.filter(x=>x.catId!=='c2');
t('nové pole (sync, smazání přes filter) → nový index',ctx.getActual('c2',null,10,2026)===0&&ctx.getTx(10,2026).length===ctx.getTx0(10,2026).length);
t('index se sám zahodí na konci úlohy (setTimeout 0)',typeof ctx._cas==='function');
console.log('── rychlost ──');
S.transactions=txs; ctx.ffTxIndexZrus();
const mer=(f)=>{const a=process.hrtime.bigint();f();return Number(process.hrtime.bigint()-a)/1e6;};
const zatez=(ga)=>{for(let y=2024;y<=2026;y++)for(let m=0;m<12;m++)for(const c of cats)for(const sub of [null,...(c.subs||[])])ga(c.id,sub,m,y);};
const t0=mer(()=>zatez(ctx.getActual0)), t1=mer(()=>zatez(ctx.getActual));
console.log(`     getActual × ${36*8} (3 roky, všechny kategorie): původně ${t0.toFixed(0)} ms → s indexem ${t1.toFixed(1)} ms`);
t('s indexem aspoň 10× rychlejší',t1*10<t0,{t0,t1});
const src=fs.readFileSync(najdi('app.js','../js/app.js'),'utf8'), ui=fs.readFileSync(najdi('ui.js','../js/ui.js'),'utf8');
t('save() i renderPage() zahodí index',/function save\(\) \{\n  if \(typeof ffTxIndexZrus === 'function'\) ffTxIndexZrus\(\);/.test(src)&&/rcptRozdelVse\(\); \} catch\(e\) \{ console\.warn\(e\); \} \}\n  if \(typeof ffTxIndexZrus === 'function'\) ffTxIndexZrus\(\);/.test(src)&&/function renderPage\(\)\{\n  if \(typeof ffTxIndexZrus === 'function'\) ffTxIndexZrus\(\);/.test(ui));
console.log('── kolize globálních jmen mezi moduly ──');
{ //  v13.16: _ffTxIdx už existoval v app.js → „Identifier has already been declared“ a helpers.js se nenačetl.
  //  Hlídá všechny moduly z app.html: stejné let/const/class na nejvyšší úrovni ve dvou souborech = rozbitá appka.
  const html=fs.readFileSync(najdi('app.html','../app.html'),'utf8');
  const soubory=[...html.matchAll(/(?:<script src|<meta name="ff-admin-src" content)="js\/([\w.\-]+\.js)\?v=/g)].map(m=>m[1]);   // i líně načítaný admin
  const kde={}, kolize=[];
  for(const f of soubory){ const cesta=najdi(f,'../js/'+f); if(!cesta) continue;
    for(const m of fs.readFileSync(cesta,'utf8').matchAll(/^(?:let|const|class)\s+([A-Za-z_$][\w$]*)/gm)){
      if(kde[m[1]]&&kde[m[1]]!==f) kolize.push(m[1]+': '+kde[m[1]]+' × '+f); else kde[m[1]]=f; } }
  t('žádné let/const/class stejného jména ve dvou modulech ('+soubory.length+' souborů)',!kolize.length,kolize); }
console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1);
