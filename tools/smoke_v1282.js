// FinanceFlow · smoke test · v12.82 · report bar podle čerpání, témata u ručního rozdělení,
//  Použít na všechny (🧠 + podkategorie), živý náhled Kam se zapíše, osiřelé aktivum z přesunů
const vm=require('vm'),fs=require('fs'),path=require('path');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const vyber=(src,n)=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('chybí '+n);let d=0,k=src.indexOf('{',i);for(;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)break;}}return src.slice(i,k+1);};

console.log('── Měsíční report → Rozpočtové zdraví ──');
const pj=R('js/projects.js');
t('šířka baru = útrata / plán (čerpání), ne skóre',/const barW = noLimit \? 100 : \(\(_eff>0 && _eff!==Infinity\) \? Math\.max\(0, Math\.min\(100, spent\/_eff\*100\)\)/.test(pj));
t('barva baru dál podle skóre',/const scColor = noLimit \? '#565c74' : healthColor\(sc\);/.test(pj));
t('popisek „% příjmu“ místo „% základu“ u dlaždice',/\$\{pctOfInc\} % příjmu\$\{noLimit/.test(pj)&&!/\$\{pctOfInc\} % základu/.test(pj));
//  výpočet na příkladu z obrazovky: 290 / 1 000 → 29 %
const bw=(spent,eff,noLimit,sc)=>noLimit?100:((eff>0&&eff!==Infinity)?Math.max(0,Math.min(100,spent/eff*100)):Math.min(100,sc));
t('290 / 1 000 Kč → bar 29 %',Math.round(bw(290,1000,false,100))===29);
t('0 / 200 Kč → prázdný bar, přečerpáno → max 100 %',bw(0,200,false,100)===0&&bw(1500,1000,false,20)===100);
t('NEGATIVNÍ: kategorie bez limitu dál plný šedý bar',bw(190,Infinity,true,null)===100);

console.log('── ⭐ témata u ručně rozdělené platby ──');
const c={console,Math,JSON,String,Object,Set,Array,Date};c.window=c;
c.S={uiCfg:{temata:{t1:{id:'t1',nazev:'Pivo',ikona:'🍺',kdy:1},t2:{id:'t2',nazev:'Káva',ikona:'☕',kdy:2}},temataPametTx:{'lucina':['t2']}}};
c.normName=s=>String(s||'').toLowerCase().trim();
vm.createContext(c);vm.runInContext(R('js/temata.js'),c);
const cast=c.temaSplitNaCast({name:'Lucina'},['t1']);
t('část dostane zvolené téma',JSON.stringify(cast.temata)==='["t1"]',cast);
t('téma z paměti platby, které u části vypnu, jde do temataNe',JSON.stringify(cast.temataNe)==='["t2"]',cast);
t('efektivní témata části = jen Pivo',JSON.stringify(c.temataTx(cast))==='["t1"]',c.temataTx(cast));
const c2=c.temaSplitNaCast({name:'Lucina'},['t2','t9']);
t('neexistující téma se zahodí, téma z paměti potvrzené → bez temataNe',JSON.stringify(c2.temata)==='["t2"]'&&!c2.temataNe,c2);
const pam0=JSON.stringify(c.S.uiCfg.temataPametTx);c.temaSplitNaCast({name:'Lucina'},['t1']);
t('NEGATIVNÍ: paměť podle názvu platby se při rozdělení nemění',JSON.stringify(c.S.uiCfg.temataPametTx)===pam0);
const h=c.temaSplitRadekHTML(3,['t1']);
t('řádek části má chipy témat se stavem',/id="split-tema-3" data-temata="t1"/.test(h)&&/temaSplitPrepni\(3,'t2'\)/.test(h));
c.S.uiCfg.temata={};
t('NEGATIVNÍ: bez založených témat se řádek nevykreslí',c.temaSplitRadekHTML(3,[])==='');
const tm=R('js/temata.js');
t('úprava rozdělené platby ukáže, kde téma nastavit',/Platba je rozdělená – téma nastavíš u jednotlivých částí/.test(tm));

console.log('── editor účtenky: Použít na všechny ──');
const rc=R('js/receipts.js');
const it=[{name:'ROHLÍK',_fromMemory:true,itemCatId:'potr',itemSubcat:''},
          {name:'MÝDLO',_fromMemory:true,itemCatId:'drog',itemSubcat:''},
          {name:'JOGURT',itemCatId:'potr',itemSubcat:''},
          {name:'CHLEB',_fromMemory:true,itemCatId:'potr',itemSubcat:'Pekárna'}];
let toast='';
const e={console,rpEditor:()=>({items:it}),getData:()=>({categories:[{id:'potr',name:'Nákupy potravin',icon:'🛒'}]}),rpRender:()=>{},showToast:m=>{toast=m;},
  document:{getElementById:id=>id==='rp_h_cat'?{value:'potr'}:id==='rp_h_sub'?{value:'Obchůdek'}:null}};
vm.createContext(e);vm.runInContext(vyber(rc,'rpHromadnePouzij'),e);e.rpHromadnePouzij();
t('rohlík s 🧠 ve stejné kategorii dostane podkategorii',it[0].itemSubcat==='Obchůdek'&&it[0]._fromMemory===true,it[0]);
t('běžná položka dostane kategorii i podkategorii',it[2].itemSubcat==='Obchůdek'&&it[2].itemCatId==='potr');
t('NEGATIVNÍ: 🧠 s jinou kategorií zůstává',it[1].itemCatId==='drog'&&it[1].itemSubcat==='',it[1]);
t('NEGATIVNÍ: 🧠 s vlastní podkategorií se nepřepíše',it[3].itemSubcat==='Pekárna');
t('hláška počítá 2 položky a 1 ponechanou',/u 2 položek · 1 s 🧠 ponecháno/.test(toast),toast);
t('ruční změna podkategorie hned přepočítá „Kam se účtenka zapíše“',/r\.items\[i\]\._rucne = true; r\.items\[i\]\._fromMap = false;\s*\/\/[^\n]*\n\s*const kam = document\.getElementById\('rp_kam'\); if \(kam && typeof rpKamHTML === 'function'\) kam\.innerHTML = rpKamHTML\(r\);/.test(rc));

console.log('── 💎 Finanční aktiva: osiřelé aktivum z přesunů ──');
const as=R('js/assets.js');
const a={console,Math,Object,Date,uid:()=>'n'+Math.random(),save:()=>{}};vm.createContext(a);
vm.runInContext('const _SAVE_ASSET_NAMES=[];'+vyber(as,'syncInvestmentAssets')+vyber(as,'assetSmazatelne'),a);
a.S={categories:[{id:'inv',type:'transfer',icon:'📈'},{id:'pen',type:'transfer',icon:'👴'}],wallets:[],
  assets:[{id:'A',name:'DIP',linkedKey:'inv::DIP',linkedCatId:'inv',linkedSub:'DIP',auto:true,invested:500,value:520,valueBaseline:520,investedAtBaseline:500},
          {id:'B',name:'DIP',linkedKey:'pen::DIP',linkedCatId:'pen',linkedSub:'DIP',auto:true,invested:1000,value:1000}],
  transactions:[{id:1,type:'expense',catId:'pen',subcat:'DIP',amount:1000},{id:2,type:'expense',catId:'pen',subcat:'DIP',amount:500}]};
a.syncInvestmentAssets();
const A=a.S.assets.find(x=>x.id==='A'),B=a.S.assets.find(x=>x.id==='B');
t('přeřazený 📈 DIP bez transakcí → 0 Kč a „bez transakcí“',A.osirele===true&&A.invested===0&&A.value===0,A);
t('👴 DIP má obě platby: 1 500 Kč',B.invested===1500&&B.value===1500&&!B.osirele,B);
t('osiřelé jde smazat ✕, napojené s transakcemi ne',a.assetSmazatelne(A)&&!a.assetSmazatelne(B)&&a.assetSmazatelne({id:'X'}));
a.S.transactions.push({id:3,type:'expense',catId:'inv',subcat:'DIP',amount:100});a.syncInvestmentAssets();
t('když transakce zase přibude, aktivum ožije a vrátí se ruční baseline',!A.osirele&&A.invested===100&&A.value===120&&!A.predOsirenim,A);
a.S.transactions=[];a.syncInvestmentAssets();
t('NEGATIVNÍ: bez jediné přesunové transakce (data se načítají) se nic nenuluje',!A.osirele&&A.value===120&&B.value===1500);
t('karta: štítek „bez transakcí“ a ✕ podle assetSmazatelne',/asset\.osirele\?` <span[^`]*bez transakcí<\/span>`/.test(as)&&/\$\{assetSmazatelne\(asset\)\?`<button class="btn btn-danger btn-icon btn-sm" onclick="assetDelete/.test(as));
t('smazání osiřelého aktiva už neblokuje hláška',/if \(_a && _a\.linkedKey && !_a\.osirele\) \{ alert\(/.test(as));

console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
