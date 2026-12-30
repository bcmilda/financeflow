// FinanceFlow · smoke test · v13.08 (S31) · hledání v Nákupním seznamu podle kódu/značky · charakter výdaje podkategorie
//  Milan: „hledal jsem oplatku Kofila, ale její název v kartě je ‚oplatka polomáčená s příchutí cappuccino‘“
//         „charakter výdaje u podkategorie, bude to lepší než pro celou kategorii“
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const nakup=R('nakup.js','../js/nakup.js'), stats=R('stats.js','../js/stats.js'), proj=R('projects.js','../js/projects.js'),
  kalk=R('kalkulacky.js','../js/kalkulacky.js'), html=R('app.html','../app.html'), helpers=R('helpers.js','../js/helpers.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const fnSrc=(src,name)=>{const i=src.indexOf('function '+name+'(');if(i<0)throw new Error('chybí '+name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}};

console.log('── 🛒 hledání podle názvu z čárového kódu a značky ──');
const c={console,Object,String,Array,Set,Map,Math,JSON,window:{}};
vm.createContext(c);
vm.runInContext('var NORM_JEDNOTKY_RE_G=/(\\d+(?:[.,]\\d+)?)\\s*(g|kg|ml|l|ks)\\b/g;\n'+fnSrc(helpers,'normName')+'\n'+fnSrc(nakup,'nakupNormKey')+'\n'+fnSrc(nakup,'nakupHledText')+'\n'+fnSrc(nakup,'nakupVyrobkyZUctenek')+'\n'+fnSrc(nakup,'nakupHledejVyrobky')
  +'\nfunction eanNazevVyrobku(p){return p.nazevCs||p.nazev||"";}',c);
const rc=[
  {date:'2026-11-02',items:[{name:'OPL POLOM CAPP',nazevAI:'oplatka polomáčená s příchutí cappuccino',ean:'8594001234567',eanNazev:'Oplatka polomáčená cappuccino'}]},
  {date:'2026-12-01',items:[{name:'OPL POLOM CAPP',ean:'8594001234567'},{name:'Rohlík',lineTotal:3}]},
];
const prod=e=>e==='8594001234567'?{stav:'nalezeno',znacka:'Kofila',nazev:'Kofila oplatka cappuccino'}:null;
const V=c.nakupVyrobkyZUctenek(rc,prod);
t('karty po výrobcích: kód + rohlík = 2',V.length===2,V.map(k=>k.karta));
const kof=V.find(k=>k.ean);
t('karta s kódem drží značku a název z kódu',kof.znacka==='Kofila'&&kof.eanNazev==='Oplatka polomáčená cappuccino',kof);
t('„kofila“ najde oplatku (značka z karty výrobku)',c.nakupHledejVyrobky('kofila',V).length===1);
t('„kofila oplatka“ – slova v libovolném pořadí',c.nakupHledejVyrobky('oplatka kofila',V).length===1);
t('bez diakritiky: „polomacena“ najde „polomáčená“',c.nakupHledejVyrobky('polomacena',V).length===1);
t('„cappucc“ (začátek slova) najde',c.nakupHledejVyrobky('cappucc',V).length===1);
t('výklad AI je prohledávaný („příchutí“)',c.nakupHledejVyrobky('prichuti',V).length===1);
t('nesouvisející slovo nic nenajde',c.nakupHledejVyrobky('kofila rohlik',V).length===0);
t('bez cache karty výrobku pořád najde podle názvu z kódu',c.nakupHledejVyrobky('oplatka cappuccino',c.nakupVyrobkyZUctenek(rc,()=>null)).length===1);
t('našeptávač bere nejdřív vlastní výrobky, pak katalog komunity (bez duplicit)',/nakupHledejVyrobky\(val, _nakupVlastniVyrobky\(\)\)/.test(nakup)&&/komunita\.filter\(c => !uz\.has\(c\.klic\)\)/.test(nakup));
t('pod názvem ukazuje 📷 název z kódu',/pod: ean && nakupHledText\(ean\) !== nakupHledText\(jmeno\) \? '📷 ' \+ ean/.test(nakup));

console.log('── 🏷️ charakter výdaje podkategorie ──');
const s={console,Object,String,Array,window:{}};
vm.createContext(s);
vm.runInContext(stats.slice(stats.indexOf('const EXPENSE_CHAR_LABELS'),stats.indexOf('Object.assign(window,{catSubCharMapa,vydajCharakterFn});')),s);
const D={categories:[{id:'auto',expenseChar:'variable',subChar:[{s:'Pojištění',c:'regular'},{s:'Servis',c:'irregular'},{s:'X',c:'nesmysl'}]},{id:'jidlo',expenseChar:''}]};
const ch=s.vydajCharakterFn(D);
t('podkategorie s vlastním charakterem (Pojištění → pravidelný)',ch({catId:'auto',subcat:'Pojištění'})==='regular');
t('podkategorie bez vlastního → charakter kategorie (Benzín → variabilní)',ch({catId:'auto',subcat:'Benzín'})==='variable');
t('bez podkategorie → kategorie',ch({catId:'auto'})==='variable');
t('neplatná hodnota se ignoruje',ch({catId:'auto',subcat:'X'})==='variable');
t('kategorie bez charakteru → ""',ch({catId:'jidlo',subcat:'Pečivo'})==='');
t('hasChar',ch.hasChar===true&&s.vydajCharakterFn({categories:[{id:'a',expenseChar:'',subChar:[{s:'b',c:'none'}]}]}).hasChar===false);
t('jen podkategorie s charakterem stačí na hasChar',s.vydajCharakterFn({categories:[{id:'a',expenseChar:'',subChar:[{s:'b',c:'regular'}]}]}).hasChar===true);
t('ukládá se pole {s,c}, ne objekt s názvem jako klíčem (tečka v názvu)',/obj\.subChar=sc\.length\?sc:null/.test(stats)&&/\.map\(x=>\(\{s:x,c:_catSubChar\[x\]\}\)\)/.test(stats));
t('ukládá jen odlišné od kategorie a jen u výdajů',/_catSubChar\[x\]!==expenseChar/.test(stats)&&/\(type==='expense'\|\|type==='both'\)\?_catSubsList/.test(stats));
t('okno kategorie: seznam podkategorií s výběrem charakteru',/<div id="catSubCharList"><\/div>/.test(html)&&/function catSubCharRender\(\)/.test(stats)&&/↳ jako kategorie/.test(stats));
t('odebraná podkategorie zahodí i svůj charakter',/function catSubRemove\(i\)\{ const s=_catSubsList\[i\]; if\(s!=null\) delete _catSubChar\[s\];/.test(stats));
t('Radar (graf týdnů, Do výplaty) a Kalkulačky berou charakter podkategorie',/const chOf=_radarVydajCh\(D\)/.test(proj)&&/const _chOf=_radarVydajCh\(D\)/.test(proj)&&/if\(typeof vydajCharakterFn==='function'\) return vydajCharakterFn\(D\)/.test(proj)&&!/charBy/.test(proj)&&/if \(chOf\(t\) === 'regular'\) return;/.test(kalk));
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
