// FinanceFlow · smoke test · v13.16 (S31) · TODO-425 💡 Rychlá kontrola zdarma (bez AI)
//  Tipy z pravidel: překročený / skoro vyčerpaný limit, nárůst proti průměru 3 předchozích měsíců s daty,
//  nejbližší splatnost. Čísla přes getActual a catLimitVydaju (stejně jako Kategorie). AI jen na tlačítko.
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
//  září: Jídlo 6 000 nad limitem 5 300 → tip limitu (správně); bez dat je srpen
const ai=R('ai.js','../js/ai.js'), hp=R('helpers.js','../js/helpers.js'), pj=R('projects.js','../js/projects.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,400))}};
const pick=(src,n)=>{const a=src.search(new RegExp('function '+n+'\\('));if(a<0)throw new Error('chybí '+n);let d=0,j=src.indexOf('{',src.indexOf(')',a));for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(a,k+1)}}};
const vyrez=(od,po)=>{const a=hp.indexOf(od);const b=hp.indexOf(po,a);return hp.slice(a,b);};
const kod=vyrez('let _ffMesIdx = new WeakMap()','// FIX-069')+vyrez('const isTransferTx=','// v8.58')+vyrez('const txCZK=(t,data)=>{','window.txCZK=txCZK;')
  +vyrez('const getActual=(catId,sub,m,y,data,type)=>{','// ══════════════════════════════════════════════════════\n//  v8.73')
  +pick(pj,'catLimitVydaju')+'\n'+['rychlaKontrolaTipy','rychlaKontrolaHTML','rychlaKontrolaProAI'].map(n=>pick(ai,n)).join('\n')
  +'\nthis.rychlaKontrolaTipy=rychlaKontrolaTipy;this.rychlaKontrolaHTML=rychlaKontrolaHTML;this.rychlaKontrolaProAI=rychlaKontrolaProAI;this.ffTxIndexZrus=ffTxIndexZrus;';
const tx=[];let id=1;const add=(d,c,a,x)=>tx.push(Object.assign({id:id++,date:d,type:'expense',catId:c,amount:a},x||{}));
//  září–listopad: Restaurace 2 000, Jídlo 6 000; prosinec (probíhá, 17.): Restaurace 3 600, Jídlo 5 000, Bydlení 13 000 (limit 12 000)
for(const m of ['09','10','11']){ add(`2026-${m}-10`,'rest',2000); add(`2026-${m}-12`,'jidlo',6000); add(`2026-${m}-02`,'byd',12000); }
add('2026-12-05','rest',3600); add('2026-12-06','jidlo',5000); add('2026-12-02','byd',13000);
add('2026-12-08','spor',9000); add('2026-12-09','rest',50000,{transferId:'x'});   // přesun se nepočítá
const S={curMonth:11,curYear:2026,transactions:tx,uiCfg:{},categories:[{id:'rest',name:'Restaurace',icon:'🍽️',type:'expense'},{id:'jidlo',name:'Jídlo',icon:'🛒',type:'expense',healthAmt:5300},
  {id:'byd',name:'Bydlení',icon:'🏠',type:'expense',healthPct:30},{id:'spor',name:'Spoření',type:'transfer'}]};
let up=[{name:'Splátka úvěru',amount:3150,date:'2026-12-20',daysTo:3},{name:'Nájem',amount:12000,date:'2026-12-23',daysTo:6}];
const c={S,window:{_transferCatIds:new Set(['spor'])},getData:()=>S,getTx:null,computeBaseIncome:()=>40000,getUpcomingNotifications:()=>up,fmt:v=>String(v).replace(/\B(?=(\d{3})+(?!\d))/g,' '),
  escHtml:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),CZ_M:['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'],
  setTimeout:()=>1,Map,Set,WeakMap,Number,Date,Math,String,Object,Array,isFinite,console};
vm.createContext(c);vm.runInContext(kod+'\nthis.getTx=getTx;',c);
const D17=new Date(2026,11,17);
let r=c.rychlaKontrolaTipy(S,11,2026,D17);
const tip=d=>r.tipy.find(x=>x.druh===d);
console.log('── prosinec 2026 (probíhá, 17. 12.) ──');
t('limit: Bydlení 13 000 nad limitem 12 000 (30 % z 40 000) – o 1 000 Kč',tip('limit')&&/Bydlení: utraceno 13 000 Kč, limit 12 000 Kč – o 1 000 Kč víc/.test(tip('limit').text),r.tipy);
t('nárůst: Restaurace 3 600 proti průměru 2 000 (+80 %), přesun 50 000 se nepočítá',tip('narust')&&/Restaurace: 3 600 Kč – o 1 600 Kč \(80 %\) víc než průměr 3 předchozích měsíců \(2 000 Kč\), a měsíc ještě neskončil/.test(tip('narust').text),tip('narust'));
t('Jídlo 5 000 pod průměrem 6 000 → žádný nárůst',!r.tipy.some(x=>/Jídlo: 5 000 Kč – o/.test(x.text)));
t('splatnost: za 3 dny (20. 12.) Splátka úvěru 3 150 Kč + souhrn 2 plateb',tip('splatnost')&&/^Za 3 dny \(20\. 12\.\) splatnost: Splátka úvěru 3 150 Kč\. Do 7 dní celkem 2 platby za 15 150 Kč\.$/.test(tip('splatnost').text),tip('splatnost'));
console.log('── skoro vyčerpaný limit (bez překročení) ──');
S.categories[2].healthPct=40;   // Bydlení limit 16 000 → OK; Jídlo 5 000 z 5 300 = 94 %
c.ffTxIndexZrus(); r=c.rychlaKontrolaTipy(S,11,2026,D17);
t('Jídlo: vyčerpáno 94 % limitu, zbývá 14 dní',tip('limit')&&tip('limit').uroven==='pozor'&&/Jídlo: vyčerpáno 94 % limitu \(5 000 Kč z 5 300 Kč\), do konce měsíce zbývá 14 dní/.test(tip('limit').text),tip('limit'));
r=c.rychlaKontrolaTipy(S,11,2026,new Date(2027,0,5));
t('uzavřený měsíc: „skoro vyčerpáno“ se neukazuje, nárůst bez „neskončil“',!tip('limit')&&tip('narust')&&!/neskončil/.test(tip('narust').text),r.tipy);
console.log('── málo dat / nic k hlášení ──');
up=[]; r=c.rychlaKontrolaTipy(S,7,2026,D17);
t('srpen bez dat a bez předchozích měsíců: žádné srovnání, 0 tipů',r.mesicu===0&&r.tipy.length===0,r);
t('HTML: „zdarma · bez AI“ a hláška bez dat',/zdarma · bez AI/.test(c.rychlaKontrolaHTML(S,7,2026))&&/Srovnání s průměrem začne/.test(c.rychlaKontrolaHTML(S,7,2026)));
S.categories[0].name='<img src=x onerror=alert(1)>'; c.ffTxIndexZrus();
const h=c.rychlaKontrolaHTML(S,11,2026);
t('HTML: název kategorie ošetřený (escHtml)',!/<img/.test(h)&&/&lt;img/.test(h));
t('pro AI: nálezy jako hotová čísla',/Aplikace už spočítala/.test(c.rychlaKontrolaProAI(S)));
console.log('── napojení ──');
t('AI rádce: karta zdarma vždy, AI jen na tlačítko „🤖 Vysvětli víc s AI“',/const zdarma = typeof rychlaKontrolaHTML === 'function'/.test(ai)&&/if\(vynutit !== true\) \{ alertEl\.innerHTML = zdarma \+ _aiTipTlacitkoHTML\(\); return; \}/.test(ai)&&/🤖 Vysvětli víc s AI/.test(ai));
t('i bez přihlášení (bez AI) se karta ukáže',/rychlá kontrola z pravidel nepotřebuje AI ani přihlášení\n    const _al = document\.getElementById\('aiProactiveAlert'\);/.test(ai));
t('AI dostane nálezy pravidel do zadání',/rychlaKontrolaProAI\(D\) \+ '\\n\\n'/.test(ai));
console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1);
