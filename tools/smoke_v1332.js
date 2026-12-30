// FinanceFlow · smoke test · v13.32 (S31): počítadlo měsíců inflace, Cena talíře na osobu a vývoj, vybledlá účtenka, upřesnění potravin
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,500))}};
const cist=h=>String(h).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const pick=(s,n)=>{const i=s.indexOf('function '+n+'(');let d=0,j=s.indexOf('{',s.indexOf(')',i));for(;j<s.length;j++){if(s[j]==='{')d++;if(s[j]==='}'&&!--d)break}return s.slice(i,j+1)};
const zaklad=()=>{const c={console,Math,JSON,String,Object,Set,Map,Array,Date,Number,RegExp,Intl,isNaN,isFinite,parseFloat,parseInt,escHtml:x=>String(x==null?'':x)};c.window=c;vm.createContext(c);return c};

console.log('── Inflace: počítadlo ──');
{const inf=R('inflace.js','../js/inflace.js'),c=zaklad();
 vm.runInContext("const INFL_MIN_POLOZEK=5;const _INFL_MES_DL=['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];"+pick(inf,'_inflPocitadloHTML')+';this.f=_inflPocitadloHTML;',c);
 const T=2026*12+10,h=cist(c.f(8,T));
 t('8 měsíců: meziročně zbývá 5, poprvé za duben 2027',/Máš 8 měsíců účtenek/.test(h)&&/Meziročně 8 z 13 zbývá 5 měsíců · poprvé za duben 2027/.test(h),h);
 t('roční průměr zbývá 16, poprvé za březen 2028',/Roční průměr 8 z 24 zbývá 16 měsíců · poprvé za březen 2028/.test(h),h);
 t('24 dílků, 8 plných',(c.f(8,T).match(/height:14px/g)||[]).length===24&&(c.f(8,T).match(/background:#fb923c/g)||[]).length===8);
 t('13 měsíců: meziročně hotovo; 24: počítadlo zmizí; 0: nespadne',/Meziročně 13 z 13 ✓/.test(cist(c.f(13,T)))&&c.f(24,T)===''&&/začne s prvním/.test(c.f(0,T)));
 t('skloňování: 1 měsíc, 2 měsíce',/zbývá 1 měsíc /.test(cist(c.f(12,T)))&&/Máš 2 měsíce/.test(cist(c.f(2,T))));
 t('stejný počet jako dlaždice (C.mesicuDat)',/_inflPocitadloHTML\(C\.mesicuDat, T\)/.test(inf));}

console.log('── Cena talíře ──');
{const ch=R('chytre.js','../js/chytre.js'),c=zaklad();
 vm.runInContext("const CZ_M=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];"+ch.match(/const CH_TALIR_Z = .*;/)[0]+ch.match(/const CH_TALIR_MIN = .*;/)[0]+['chytreTalir','chytreTalirPolozky','chytreTalirVyvoj','chytreTalirVyvojHTML','chytreTalirOsobaHTML'].map(n=>pick(ch,n)).join('\n')+';Object.assign(this,{chytreTalir,chytreTalirPolozky,chytreTalirVyvoj,chytreTalirVyvojHTML,chytreTalirOsobaHTML});',c);
 const dep={utrata:it=>it.p,ziviny:()=>({kcal:200,bilkoviny:10}),jeJidlo:()=>true,gramy:()=>1000};
 const uc=(d,p,n)=>({store:'A',date:d,total:p,items:Array.from({length:n},(_,i)=>({name:'Věc '+i,p}))});
 const V=c.chytreTalirVyvoj([uc('2026-10-05',50,6),uc('2026-11-05',60,6),uc('2026-12-05',90,3),uc('2025-12-31',10,6)],11,2026,dep);
 t('12 měsíců do zvoleného, rok starý měsíc se nebere',V.length===12&&V[11].ym===2026*12+11&&V[0].ym===2026*12&&V[0].v===null,V);
 t('říjen 25 Kč, listopad 30 Kč za 1 000 kcal; prosinec jen 3 druhy → nic',V[9].v===25&&V[10].v===30&&V[11].v===null&&V[11].n===3,V.slice(9));
 const h=cist(c.chytreTalirVyvojHTML(V,{},2026*12+11));
 t('poslední platný měsíc a změna proti předchozímu',/Listopad 2026 30,0 Kč \+ 5,0 Kč \(20 %\) proti říjnu/.test(h),h);
 t('jeden měsíc = vysvětlení místo grafu',/aspoň 2 měsíce/.test(c.chytreTalirVyvojHTML(V.map((x,i)=>i===9?x:Object.assign({},x,{v:null})),{},0)));
 const D={dni:30,d:{pokrytaUtrata:3000,jidloUtrata:6000,pokryti:50,sum:{kcal:90000,bilkoviny:3000}}};
 const o=cist(c.chytreTalirOsobaHTML(D,2));
 t('2 lidé, 30 dní: 50 Kč, 1 500 kcal, 50 g; celá útrata 100 Kč',/50 Kč cena/.test(o)&&/1\s500 kcal energie/.test(o)&&/50 g bílkoviny/.test(o)&&/100 Kč na osobu/.test(o),o);
 t('bez zvoleného počtu jen otázka',/Pro kolik lidí nakupuješ/.test(c.chytreTalirOsobaHTML(D,0))&&!/kcal/.test(cist(c.chytreTalirOsobaHTML(D,0))));
 t('přiznané pokrytí, nic se nedopočítává',/50 % útraty za jídlo ÷ 30 dní ÷ 2 lidé/.test(o)&&/nedopočítává/.test(o),o);
 t('starší karty výrobků se dočtou bez AI (eanNactiVseDavky)',/eanNactiVseDavky\(rok\)/.test(R('vyziva.js','../js/vyziva.js')));}

console.log('── vybledlá účtenka ──');
{const rc=R('receipts.js','../js/receipts.js'),c=zaklad(),D={};
 c.S={receipts:[{id:1,store:'Penny Market',date:'2026-11-01',items:[{name:'JOG.BOROVK.150G',price:12.9,nazev:'Jogurt borůvkový',itemCatId:'cat1'},{name:'ROHLIK TUK.43G',price:3.5}]},{id:2,store:'Penny Market',date:'2026-11-08',items:[{name:'JOG.BOROVK.150G',price:13.9},{name:'JOG.BOROVK.400G',price:29.9},{name:'MLEKO POL.1L',price:22}]},{id:3,store:'Lidl',date:'2026-11-08',items:[{name:'KURECI PRSA',price:120}]}],uiCfg:{}};
 const a=rc.indexOf('const RCPT_ZAMENY'),b=rc.indexOf('Object.assign(window, { rcptPodobnost');
 vm.runInContext(rc.slice(a,b)+';Object.assign(this,{rcptPodobnost,rcptOcrPrehled,rcptOcrPamet,rpOcrHTML,rpOcrVarovaniHTML,rpOcrAno,rpOcrNe,rcptPodezrelyText});',c);
 c.normalizeStoreName=x=>String(x).toLowerCase();c.save=()=>{c._s=1};c.getData=()=>c.S;c.rpRender=()=>{};c.rpUpdateTotal=()=>{};c.guessItemCatId=()=>({catId:'cat1',catName:'Nákupy'});c.rpPriradOdhad=(it,g)=>{it.itemCatId=g.catId};
 const P=c.rcptPodobnost;
 t('„JOG.BOR0VK.15OG“ = „JOG.BOROVK.150G“ (jen záměny znaků)',P('JOG.BOR0VK.15OG','JOG.BOROVK.150G')===0,P('JOG.BOR0VK.15OG','JOG.BOROVK.150G'));
 t('jedno špatné písmeno',P('JOG.BORDVK.150G','JOG.BOROVK.150G')===1);
 t('jiná gramáž, jiný druh ani krátké slovo se nenabídne',P('JOG.BOROVK.250G','JOG.BOROVK.150G')===null&&P('JOG.JAHODA 150G','JOG.VANILK 150G')===null&&P('MLEKO POL.1L','MLEKO PLN.1L')===null&&P('MLEKO POL.1L','MLEKO POL.2L')===null);
 const r={store:'Penny Market',_scanTok:'x',items:[{name:'JOG.BOR0VK.15OG',price:13.9},{name:'ROHLIK TUK.43G',price:3.5},{name:'R0HLIK TUK.43G',price:35},{name:'KURECI PRSA',price:120},{name:'K0RECI PRSA',price:120}]};c.rpEditor=()=>r;
 let X=c.rcptOcrPrehled(r);
 t('nabídne jen podobnou zkratku ze stejného obchodu a s podobnou cenou',X.navrhy[0]&&X.navrhy[0].name==='JOG.BOROVK.150G'&&X.navrhy[0].n===2&&!X.navrhy[1]&&!X.navrhy[2]&&!X.navrhy[3]&&!X.navrhy[4],X.navrhy.map(x=>x&&x.name));
 t('otázka má Ano a Ne, sama nic nezmění',/Není to/.test(c.rpOcrHTML(r,0))&&/>Ano</.test(c.rpOcrHTML(r,0))&&/>Ne</.test(c.rpOcrHTML(r,0))&&r.items[0].name==='JOG.BOR0VK.15OG');
 t('3 špatné z 5 → upozornění; jen u čerstvé fotky',X.varovat&&/špatně čitelná/.test(c.rpOcrVarovaniHTML(r))&&c.rpOcrVarovaniHTML(Object.assign({},r,{_scanTok:''}))==='',X.spatne);
 c.rpOcrAno(0);
 t('Ano: název opraven, zapamatováno, otázka zmizí',r.items[0].name==='JOG.BOROVK.150G'&&c._s===1&&!c.rcptOcrPrehled(r).navrhy[0],r.items[0]);
 const r2={store:'Penny Market',items:[{name:'JOG.BOR0VK.15OG',price:13.9},{name:'JOG.BORDVK.150G',price:13}]};
 t('příště se stejné čtení opraví samo, jiné ne',c.rcptOcrPamet(r2)===1&&r2.items[0].name==='JOG.BOROVK.150G'&&r2.items[1].name==='JOG.BORDVK.150G');
 c.rpEditor=()=>r2;c.rpOcrNe(1);t('Ne: u téhle dvojice se už nezeptá, název zůstane',!c.rcptOcrPrehled(r2).navrhy[1]&&r2.items[1].name==='JOG.BORDVK.150G');
 t('ruční účtenka, položka s kódem a B12/7UP se neptají',!c.rcptOcrPrehled({store:'Penny Market',rucne:true,items:[{name:'JOG.BORDVK.150G',price:13}]}).navrhy.length&&!c.rcptOcrPrehled({store:'Penny Market',items:[{name:'JOG.BORDWK.150G',price:13,ean:'1'}]}).navrhy[0]&&!c.rcptPodezrelyText('VITAMIN B12')&&!c.rcptPodezrelyText('7UP 1,5L')&&!c.rcptPodezrelyText('ROHLIK 43G'));
 t('klíče bez znaků, které databáze nepovolí',Object.keys(c.S.uiCfg.ocrOpravy).concat(Object.keys(c.S.uiCfg.ocrNe)).every(k=>!/[.#$\[\]\/]/.test(k)));
 t('opravy běží na všech cestách čtení',(rc.match(/rcptOcrPamet\(receipt\);/g)||[]).length===2&&/rcptOcrPamet\(receipt\)/.test(R('offline-sync.js','../js/offline-sync.js')));}

console.log('── NutriDatabáze: upřesnění ──');
{const n=R('nutri.js','../js/nutri.js'),c=zaklad();vm.runInContext(pick(n,'_prNormNutri')+pick(n,'nutriAdminUpresneni')+';this.f=nutriAdminUpresneni;',c);
 const N={a:'Hořčice plnotučná',b:'Hořčice kremžská',c:'Knedlík bramborový, trh',d:'Knedlík bramborový, modelová receptura',e:'Knedlík houskový, trh'};
 t('hořčice plnotučná → i kremžská; knedlík bez dvojího bramborového',c.f('a',N).join()==='Hořčice kremžská'&&c.f('c',N).join('|').includes('Knedlík houskový')&&c.f('x',N).length===0,[c.f('a',N),c.f('c',N)]);}
console.log(`\n${ok} ✅  ${bad} ❌`); process.exit(bad?1:0);
