// FinanceFlow · smoke test · v12.83 · Měsíční report → 5 · Souhrn výdajů: pevný první sloupec
//  ve všech řádcích, rozdíl v Kč místo nesmyslných procent
const vm=require('vm'),fs=require('fs'),path=require('path');
{const _r=fs.readFileSync;fs.readFileSync=(p,...a)=>{try{return _r(p,...a);}catch(e){const b=path.join(__dirname,path.basename(String(p)));if(e.code==='ENOENT'&&b!==String(p))return _r(b,...a);throw e;}};}   // plochá složka (tools/spust_testy.sh)
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const ui=R('js/ui.js');

console.log('── tabulka: pevný první sloupec ──');
const S={curMonth:10,curYear:2026};
const D={categories:[{id:'dom',type:'expense',name:'Domácí potřeby',icon:'🧹',subs:['Drogerie','Nářadí']}],transactions:[]};
const akt={'dom||10':3171,'dom||9':1254,'dom|Drogerie|10':309,'dom|Drogerie|9':0,'dom|Nářadí|10':400,'dom|Nářadí|9':6};
const el={innerHTML:''};
const c={console,Math,JSON,String,Object,Array,Date,Intl,S,window:{},
  fmt:n=>new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(n||0),
  fmtB:n=>new Intl.NumberFormat('cs-CZ',{maximumFractionDigits:0}).format(n||0)+' Kč',
  CZ_M:['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec'],
  getData:()=>D,txCZK:t=>t.amount,isTransferTx:()=>false,
  getActual:(id,sub,m)=>akt[id+'|'+(sub||'')+'|'+m]||0,
  predictCat:(id,sub)=>sub==='Drogerie'?1:sub==='Nářadí'?380:1500,
  renderSuhrnReport:()=>{},document:{getElementById:id=>id==='cil'?el:null}};
c.window=c;vm.createContext(c);
const vy=n=>{const i=ui.indexOf('function '+n+'(');let d=0,k=ui.indexOf('{',i);for(;k<ui.length;k++){if(ui[k]==='{')d++;else if(ui[k]==='}'){d--;if(!d)break;}}return ui.slice(i,k+1);};
vm.runInContext('let _souhrnExpanded=false;'+vy('_pctCell')+vy('renderSouhrnInto')+vy('renderSouhrn'),c);
c.renderSouhrnInto('cil',{report:true});
const h=el.innerHTML;
const radky=h.split('<tr').slice(1);
const prvniBunka=r=>(r.match(/<t[dh] style="([^"]*)"/)||[])[1]||'';
t('všechny řádky (hlavička, kategorie, ↳ podkategorie, CELKEM) mají pevný první sloupec',radky.length>=5&&radky.every(r=>/position:sticky;left:0;background:var\(--surface2?\)/.test(prvniBunka(r))),radky.map(prvniBunka));
t('podkategorie má vlastní pozadí (nepřekrývá se s čísly)',/position:sticky[^"]*padding-left:20px[^"]*">↳ Drogerie/.test(h));
t('CELKEM je taky pevné',/position:sticky[^"]*">💰 CELKEM VÝDAJE/.test(h));

console.log('── procenta vs. Kč ──');
t('predikce 1 Kč, útrata 309 → „+308 Kč“, ne +30 800 %',/>1<br><span[^>]*>\+308 Kč<\/span>/.test(h)&&!/30[0-9]{3} %/.test(h),h.match(/>1<br>[^<]*<span[^>]*>[^<]*/));
t('změna z 6 Kč na 400 → „+394 Kč“ v Kč',/>\+394 Kč<\/span>/.test(h));
t('NEGATIVNÍ: běžná predikce dál v procentech (400 vs 380 → +5 %)',/>380<br><span[^>]*>\+5 %<\/span>/.test(h));
t('NEGATIVNÍ: běžná změna dál v procentech (3 171 vs 1 254 → +153 %)',/>\+153%<\/span>/.test(h));
const pc=c._pctCell;
t('_pctCell: obří změna ≥ 300 % → Kč, s procenty v nápovědě',/title="\+400 %">\+4 000 Kč</.test(pc(400,5000,1000).replace(/ /g,' ')),pc(400,5000,1000));
t('_pctCell: pokles z malé základny → „−50 Kč“',/−50 Kč/.test(pc(-62,30,80)));
t('NEGATIVNÍ: bez minulého měsíce dál „+částka“ jako dřív',/>\+309<\/span>/.test(pc(null,309,0)));

console.log(`\n${ok} OK, ${bad} chyb`);process.exit(bad?1:0);
