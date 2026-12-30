// FinanceFlow · smoke test · v12.75 · Megagraf: řazení celých skládaných sloupců + doplňkový graf pod megagrafem
//  Milan: „proč mi megagraf při skládaných sloupcích a řazení od největšího neseřadí celé sloupce?“
//         „doplňkový graf, který zachová pořadí měsíců z prvního megagrafu (přesčasy, So+Ne, noční)“
const vm=require('vm'),fs=require('fs'),path=require('path');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
const src=fs.readFileSync(path.join(__dirname,'../js/vyplatnice.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const CZ_M=['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'];
const fmt=n=>new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(n||0);
const fmtP=n=>{const x=parseFloat(n)||0;return Number.isInteger(x)?fmt(x):new Intl.NumberFormat('cs-CZ',{minimumFractionDigits:2,maximumFractionDigits:2}).format(x)};
const el={};
const c={CZ_M,fmt,fmtP,Math,JSON,Intl,String,Number,Object,Array,Set,Date,isFinite,parseFloat,console,window:{},document:{getElementById:id=>el[id]||null},
  localStorage:{getItem:()=>null,setItem(){}},S:{payslips:[],workCal:{days:{}}},showToast(m){c.toast=m}};
vm.createContext(c);
vm.runInContext(src.replace(/^const VYPL_POVAHY/m,'var S=this.S;\nconst VYPL_POVAHY')+'\nthis.S=S;',c);
//  Vymyšlená data: 6 měsíců. Víkend (spodní díl) a noční (horní díl) – součet má jiné pořadí než víkend sám.
const mes=['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06'];
const vik=[80,20,60,40,10,50], noc=[10,85,20,60,100,30], pre=[5,0,12,3,8,1], sv=[0,0,8,0,0,0];
vm.runInContext(`vyplMegaRady = function(rada){ const idx=rada.map(z=>${JSON.stringify(mes)}.indexOf(z.m));
  const p=a=>idx.map(i=>a[i]);
  return [{k:'vikendH',skup:'hodiny',label:'Hodiny o víkendu',kratce:'Víkend h',jed:'h',hodnoty:p(${JSON.stringify(vik)}),suma:true},
          {k:'nocniH',skup:'hodiny',label:'Noční hodiny',kratce:'Noční h',jed:'h',hodnoty:p(${JSON.stringify(noc)}),suma:true},
          {k:'svatekH',skup:'hodiny',label:'Hodiny ve svátek',kratce:'Svátek h',jed:'h',hodnoty:p(${JSON.stringify(sv)}),suma:true},
          {k:'prescasH',skup:'hodiny',label:'Přesčas',kratce:'Přesčas h',jed:'h',hodnoty:p(${JSON.stringify(pre)}),suma:true},
          {k:'hruba',skup:'mzda',label:'Hrubá mzda',kratce:'Hrubá',jed:'Kč',hodnoty:p([30000,31000,32000,33000,34000,35000]),suma:true}]; };
  _vyplUdalosti = function(){ return []; };`,c);
c.window._vyplRadaVse=mes.map(m=>({m}));
c.window._vyplStav={};
const obsah=()=>vm.runInContext('_vyplMegaObsah()',c);
const radky=h=>[...h.slice(h.indexOf('id="vgMega"')).matchAll(/<tr><td>(\d+)\. ([^<]+)<\/td>((?:<td>[^<]*<\/td>)+)<\/tr>/g)].map(m=>[...m[3].matchAll(/<td>([^<]*)<\/td>/g)].map(x=>+x[1].replace(/\D/g,'')||0));

console.log('── řazení skládaných sloupců ──');
c.vyplMegaNastav('rady',[{k:'vikendH',osa:'L',slot:0},{k:'svatekH',osa:'L',slot:1},{k:'nocniH',osa:'L',slot:2}]);
c.vyplMegaNastav('typ','sklad'); c.vyplMegaNastav('razeni','desc');
{ const h=obsah(), r=radky(h), soucty=r.map(x=>x[0]+x[1]+x[2]);
  t('skládané + ↓ od největší: seřazeno podle CELÉHO sloupce (součet řad)',soucty.length===6&&soucty.every((v,i)=>!i||v<=soucty[i-1])&&soucty[0]===110,soucty);
  t('NEGATIVNÍ KONTROLA: víkend (spodní díl) sám seřazený není',!r.map(x=>x[0]).every((v,i)=>!i||v<=r[i-1][0]),r.map(x=>x[0]));
  t('volba „Σ Celý sloupec“ je mezi řadami pro řazení a je zapnutá',/vg-chip on" onclick="vyplMegaNastav\('razeniK','_sum'\)"/.test(h)&&/Σ Celý sloupec/.test(h));
  c.vyplMegaNastav('razeni','asc'); const ra=radky(obsah()).map(x=>x[0]+x[1]+x[2]);
  t('↑ od nejmenší taky podle celého sloupce',ra.every((v,i)=>!i||v>=ra[i-1]),ra);
  c.vyplMegaNastav('razeni','desc'); c.vyplMegaNastav('razeniK','vikendH'); const rv=radky(obsah()).map(x=>x[0]);
  t('ručně zvolená řada (víkend) má dál přednost',rv.every((v,i)=>!i||v<=rv[i-1]),rv);
  c.vyplMegaNastav('razeniK','');
  c.vyplMegaNastav('typ','vedle'); const rs=radky(obsah()).map(x=>x[0]);
  t('sloupce vedle sebe: výchozí zůstává první řada (jako dřív), Σ jen nabídnutá',rs.every((v,i)=>!i||v<=rs[i-1])&&/razeniK','_sum'/.test(obsah()),rs);
  c.vyplMegaNastav('typ','sklad');
  c.vyplMegaNastav('rady',[{k:'vikendH',osa:'L',slot:0},{k:'hruba',osa:'L',slot:1}]);
  t('různé jednotky na hlavní ose → Σ se nenabízí (součet h + Kč nedává smysl)',!/'_sum'/.test(obsah()));
}

console.log('── doplňkový graf ──');
c.vyplMegaNastav('rady',[{k:'vikendH',osa:'L',slot:0},{k:'svatekH',osa:'L',slot:1},{k:'nocniH',osa:'L',slot:2}]);
c.vyplMegaNastav('razeni','');
{ const h=obsah();
  t('vypnutý: jen tlačítko „➕ Doplňkový graf pod megagrafem“, žádný druhý graf',/vyplDoplNastav\('zap',true\)/.test(h)&&!/id="vgMegaDopl"/.test(h)); }
c.vyplDoplNastav('zap',true);
t('zapnutí: výchozí řady přesčas, víkend, noční',c.window._vyplStav.megaDopl.rady.map(r=>r.k).join()==='prescasH,vikendH,nocniH');
c.vyplDoplRada('vikendH'); c.vyplDoplRada('nocniH');
c.vyplMegaNastav('razeni','desc');
{ const h=obsah(), mega=h.slice(h.indexOf('id="vgMega"'),h.indexOf('id="vgMegaDopl"')), dopl=h.slice(h.indexOf('id="vgMegaDopl"'));
  const x=s=>[...(s.match(/<div class="vg-x">([\s\S]*?)<\/div>/)||['',''])[1].matchAll(/>([^<]+)<\/span>/g)].map(m=>m[1]).join('|');
  t('druhý graf je pod megagrafem, před tabulkou',h.indexOf('id="vgMegaDopl"')>h.indexOf('id="vgMega"')&&h.indexOf('id="vgMegaDopl"')<h.indexOf('<table'));
  t('měsíce ve STEJNÉM pořadí jako megagraf (i seřazené)',x(mega)&&x(mega)===x(dopl),[x(mega),x(dopl)]);
  const g=c.window._vyplGraf;
  const prvni=g.vgMegaDopl.cteni(0);
  t('popisek doplňkového grafu: 1. měsíc megagrafu (Kvě 26, součet 110 h) a jeho přesčas 8 h',/Květen 2026/i.test(prvni)&&/8 h/.test(prvni)&&/1\. místo v megagrafu/.test(prvni),prvni);
  t('grafy jsou propojené (klepnutí vybere měsíc v obou)',g.vgMega.spoj==='vgMegaDopl'&&g.vgMegaDopl.spoj==='vgMega');
  const okr=s=>(s.match(/margin-right:(\d+)px/)||[])[1];
  t('stejný pravý okraj → sloupce pod sebou lícují',okr(mega)&&okr(mega)===okr(dopl),[okr(mega),okr(dopl)]);
}
c.vyplDoplOsa('prescasH','P');
{ const h=obsah(), mega=h.slice(h.indexOf('id="vgMega"'),h.indexOf('id="vgMegaDopl"')), dopl=h.slice(h.indexOf('id="vgMegaDopl"'));
  const okr=s=>(s.match(/margin-right:(\d+)px/)||[])[1];
  t('vedlejší osa jen v doplňkovém grafu → oba grafy mají okraj 44 px',okr(mega)==='44'&&okr(dopl)==='44',[okr(mega),okr(dopl)]); }
['vikendH','nocniH','svatekH','hruba'].forEach(k=>c.vyplDoplRada(k));
t('nejvýš 4 řady (pak upozornění)',c.window._vyplStav.megaDopl.rady.length===4&&/nejvýš 4/.test(c.toast||''));
c.vyplMegaPohled('hrubaCista');
t('rychlý pohled megagrafu doplňkový graf nevypne',c.window._vyplStav.megaDopl.zap===true&&/id="vgMegaDopl"/.test(obsah()));
c.vyplDoplNastav('zap',false);
t('✕ Skrýt: graf zmizí, řady zůstanou uložené',!/id="vgMegaDopl"/.test(obsah())&&c.window._vyplStav.megaDopl.rady.length===4);
console.log(`\n${ok} OK, ${bad} chyb`); if(bad) process.exitCode=1;
