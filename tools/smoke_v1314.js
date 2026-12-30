// FinanceFlow · smoke test · v13.14 (S31) · audit S30 A5 (text s HTML v datech) + A23 (otisky SRI)
//  Běhový test v Chromiu přes všechny stránky: tools/xss_beh.py (tento soubor kontroluje funkce).
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const R=(...c)=>fs.readFileSync(najdi(...c),'utf8');
const hp=R('helpers.js','../js/helpers.js'), ui=R('ui.js','../js/ui.js'), st=R('stats.js','../js/stats.js'), app=R('app.js','../js/app.js'),
  uc=R('ucet.js','../js/ucet.js'), imp=R('import.js','../js/import.js'), es=R('ean-sken.js','../js/ean-sken.js'), sh=R('share.js','../js/share.js'), pr=R('projects.js','../js/projects.js');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const pick=(src,n)=>{const a=src.indexOf('function '+n+'(');if(a<0)throw new Error('chybí '+n);let d=0,j=src.indexOf('{',a);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(a,k+1)}}};
const c={window:{},Object,String,Array}; vm.createContext(c);
vm.runInContext(['_stripTags','sanitizeUserData','_stripTagsVse','escHtml','ffJsArg','ffFotoUrl'].map(n=>pick(hp,n)).join('\n'),c);

console.log('── A5 · data: < > pryč ze VŠECH textů ──');
const D={transactions:{a:{id:'a',name:'Pivo <b>',receiptItems:[{name:'Rohlík<img src=x onerror=alert(1)>',itemSubcat:'Pečivo>',tag:'<s>'}]}},
  receipts:[{store:'Lidl<script>',items:[{name:'Máslo<svg onload=x>',nazevAI:'a<b'}]}],projects:[{desc:'<img src=x>Dárky'}],
  wishes:[{desc:'Moře<'}],categories:[{name:'Jídlo<',subs:['Pečivo<i>']}],uiCfg:{karty:{e1:{nazevObal:'Džus<br>'}}}};
c.sanitizeUserData(D);
const vse=JSON.stringify(D);
t('žádné < ani > v celých datech (účtenky, položky, štítky, popisy, uiCfg)',!/[<>]/.test(vse),vse.match(/.{0,20}[<>].{0,20}/g));
t('transakce z objektu na pole (beze změny)',Array.isArray(D.transactions)&&D.transactions[0].receiptItems[0].name==='Rohlíkimg src=x onerror=alert(1)');
t('text bez < > se nemění, čísla a null zůstanou',(()=>{const x={a:'Pivo "Plzeň" & spol.',b:5,c:null,d:['x']};c.sanitizeUserData(x);return x.a==='Pivo "Plzeň" & spol.'&&x.b===5&&x.c===null&&x.d[0]==='x';})());

console.log('── A5 · atributy a JS v atributu ──');
t('ffJsArg: uvozovky neutrhnou atribut, apostrof nezlomí JS',c.ffJsArg(`Pivo "X" a McDonald's`)==='Pivo &quot;X&quot; a McDonald\\\'s');
t('ffJsArg: zpětné lomítko a nový řádek',c.ffJsArg('a\\b\nc')==='a\\\\b c');
t('ffFotoUrl: jen https, escapované',c.ffFotoUrl('https://lh3.googleusercontent.com/a/x=s96')==='https://lh3.googleusercontent.com/a/x=s96'&&c.ffFotoUrl('javascript:alert(1)')===''&&c.ffFotoUrl('https://x.cz/a" onerror="x')===''&&c.ffFotoUrl(null)==='');
t('Dashboard bubliny: bEsc = ffJsArg',/function bEsc\(s\)\{return \(typeof ffJsArg==='function'\)\?ffJsArg\(s\|\|''\)/.test(ui));
t('Dashboard treemap: showTreemapTip s ffJsArg',/showTreemapTip\('\$\{ffJsArg\(cat\.id\)\}','\$\{ffJsArg\(cat\.icon\+' '\+cat\.name\)\}'/.test(ui));
t('Kategorie: „Sdílené téma s:“ escapované a bez zdvojeného title',/title="Sdílené téma s: \$\{escHtml\(sharedNames\.join\(', '\)\)\}"/.test(st)&&/border-radius:8px" \$\{sharedTitle\}>⟷ sdílené/.test(st));
t('Měsíční report: dlaždice kategorie title escapovaný',/class="cat-tile" title="\$\{escHtml\(cat\.name\)\}:/.test(pr));
t('menu: jméno, avatar a fotka člena domácnosti ošetřené',/const name = escHtml\(p\?\.profile\?\.displayName/.test(app)&&/const avatar = \(prof, user\) => \{ const f = ffFotoUrl/.test(app));
t('Rodinný souhrn a Sdílení: jméno a fotka člena ošetřené',/\$\{escHtml\(m\.name\)\}/.test(st)&&/ffFotoUrl\(m\.photo\)/.test(st)&&/\$\{escHtml\(p\.profile\?\.displayName\|\|'Partner'\)\}/.test(st)&&/title="\$\{escHtml\(t\.memberName\)\}"/.test(st));
t('Můj účet: avatar a fotka ošetřené',/const _foto = ffFotoUrl\(prof\.photoURL/.test(uc));

console.log('── A23 · otisky SRI ──');
const sri=hp.slice(hp.indexOf('const FF_SRI = {'),hp.indexOf('};',hp.indexOf('const FF_SRI = {')));
const pary=[...sri.matchAll(/'(https:[^']+)': '(sha384-[A-Za-z0-9+/=]+)'/g)];
t('6 adres s otiskem sha384',pary.length===6,pary.length);
t('stejný soubor = stejný otisk (unpkg i jsdelivr)',pary.filter(p=>/zxing/.test(p[1])).every((p,i,a)=>p[2]===a[0][2])&&pary.filter(p=>/tesseract/.test(p[1])).every((p,i,a)=>p[2]===a[0][2]));
t('čtečka kódů a OCR načítají přes ffNactiSkript',(es.match(/await ffNactiSkript\(url\)/g)||[]).length===3&&!/document\.createElement\('script'\); sc\.src = url/.test(es));
t('pdf.js z jsdelivr (pdfjs-dist) s otiskem',/const PDFJS_CDN = 'https:\/\/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@3\.11\.174\/build\/pdf\.min\.js'/.test(imp)&&/script\.integrity = FF_SRI\[PDFJS_CDN\]/.test(imp));
t('QR kód s otiskem',/script\.integrity = FF_SRI\[script\.src\]/.test(sh));
t('každá adresa knihovny v kódu má otisk (worker OCR se otiskem chránit nedá)',[...es.matchAll(/'(https:\/\/[^']+\.min\.js)'/g)].map(m=>m[1]).filter(u=>!/worker\.min\.js$/.test(u)).concat([imp.match(/PDFJS_CDN = '([^']+)'/)[1]]).every(u=>sri.includes("'"+u+"'")));
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
