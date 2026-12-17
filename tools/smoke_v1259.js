// FinanceFlow · smoke test · v12.59 (S29) · mrtvé odkazy na stránky a okna (pád appky po klepnutí), Co kdyby zdražilo v Kalkulačkách
// Negativní kontrola: na v12.58 padá (showPage('review'), showPage('receipts'), closeModal('txModal')).
// Hlídá CELOU appku: každý showPage('…') musí mířit na existující stránku a každé openModal/closeModal('…') na existující okno.
const fs = require('fs'), path = require('path');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const dirJs = [path.join(__dirname, '../js'), __dirname].find(d => fs.existsSync(path.join(d, 'helpers.js')));
const htmlP = [path.join(__dirname, '../app.html'), path.join(__dirname, 'app.html')].find(p => fs.existsSync(p));
const src = {}; fs.readdirSync(dirJs).filter(f => f.endsWith('.js') && !/^smoke_|^check_|^test_/.test(f)).forEach(f => { src[f] = fs.readFileSync(path.join(dirJs, f), 'utf8'); });
src['app.html'] = fs.readFileSync(htmlP, 'utf8');
const vse = Object.values(src).join('\n');
const radek = (s, i) => s.slice(0, i).split('\n').length;

console.log('── odkazy na stránky ──');
const stranky = new Set([...src['app.html'].matchAll(/id="page-([A-Za-z0-9_-]+)"/g)].map(m => m[1]));
t('appka má stránky (kontrola čte správný soubor)', stranky.size > 30 && stranky.has('denik') && stranky.has('uctenky'), stranky.size);
const mrtve = [];
Object.keys(src).forEach(f => { for (const m of src[f].matchAll(/showPage(?:ByName|Premium)?\(\s*'([A-Za-z0-9_-]+)'/g)) if (!stranky.has(m[1])) mrtve.push(`${f}:${radek(src[f], m.index)} → ${m[1]}`); });
t('žádný showPage(\'…\') nemíří na stránku, která neexistuje', mrtve.length === 0, mrtve);
t('odkaz „Ohodnoť pár největších útrat“ otevře hodnocení v Měsíčním reportu', /function revOtevriHodnoceni\(\) \{\s*window\._reviewOpen = true;\s*if \(typeof showPage === 'function'\) showPage\('report'\);/.test(src['review.js']) && (src['review.js'].match(/onclick="revOtevriHodnoceni\(\);return false"/g) || []).length === 2);
t('showPage s neznámou stránkou nic neschová (pojistka je před schováním stránek)', (s => { const a = s.indexOf("if(!document.getElementById('page-'+name)){"), b = s.indexOf("document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));", s.indexOf('function showPage(name,el){')); return a > 0 && b > 0 && a < b && /console\.error\('\[showPage\] neznámá stránka:',name\);[\s\S]{0,140}return;/.test(s); })(src['helpers.js']));

console.log('── okna ──');
const idy = new Set([...vse.matchAll(/\bid\s*=\s*\\?["']([A-Za-z0-9_-]+)\\?["']/g)].map(m => m[1]));
const okna = [];
Object.keys(src).forEach(f => { for (const m of src[f].matchAll(/(?:openModal|closeModal)\('([A-Za-z0-9_-]+)'\)/g)) if (!idy.has(m[1])) okna.push(`${f}:${radek(src[f], m.index)} → ${m[1]}`); });
t('žádné openModal / closeModal(\'…\') nemíří na okno, které neexistuje', okna.length === 0, okna);
t('closeModal s neznámým oknem neshodí zbytek tlačítka', /function closeModal\(id\)\{const e=document\.getElementById\(id\); if\(e\) e\.classList\.remove\('open'\);/.test(src['import.js']));
t('tlačítko Měřidla v okně transakce zavírá správné okno (modalAdd)', /closeModal&&closeModal\('modalAdd'\);showPage\('energie'\)/.test(src['meridla.js']));

console.log('── tlačítka volají existující funkce ──');
const defs = new Set([...vse.matchAll(/(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
[...vse.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)].forEach(m => defs.add(m[1]));
[...vse.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(|function|[A-Za-z_$][\w$]*\s*=>)/g)].forEach(m => defs.add(m[1]));
[...vse.matchAll(/Object\.assign\(window,\s*\{([^}]*)\}/g)].forEach(m => m[1].split(',').forEach(x => defs.add(x.trim().split(':')[0].trim())));
const vest = new Set('if return event this alert confirm prompt setTimeout parseInt parseFloat String Number Math JSON document window location navigator history console Date Array Object encodeURIComponent decodeURIComponent isNaN open close focus blur print scrollTo requestAnimationFrame void typeof new function catch try for while switch Boolean isFinite gtag fetch clearTimeout getComputedStyle matchMedia scroll onclick writeText'.split(' '));
const chybi = {};
Object.keys(src).forEach(f => { for (const m of src[f].matchAll(/\bon(?:click|change|input|keydown|keyup|submit|blur|focus)\s*=\s*(\\?["'])(.*?)\1/g)) for (const g of m[2].matchAll(/(?<![\w$.'"`])([A-Za-z_$][\w$]*)\s*\(/g)) if (!vest.has(g[1]) && !defs.has(g[1])) (chybi[g[1]] = chybi[g[1]] || []).push(`${f}:${radek(src[f], m.index)}`); });
t('každá funkce volaná z tlačítka nebo pole je v appce definovaná', Object.keys(chybi).length === 0, chybi);

console.log('── Co kdyby zdražilo v Kalkulačkách ──');
t('karta je v Kalkulačkách a v Inflaci už ne', /chytreZdra(zeniCard|zeniTelo)\(D, \(typeof _inflCollect === 'function' \? _inflCollect\(\)\.obs : \[\]\)\)/.test(src['kalkulacky.js']) && !/chytreZdrazeniCard\(/.test(src['inflace.js']) && /h \+= chytreSlevyCard\(all\.obs\);/.test(src['inflace.js']));
t('přepnutí procenta překreslí jen kartu, ne stránku', /el\.replaceWith\(t\.firstElementChild\);/.test(src['chytre.js']) && !/function chytreZdrazeniPct[\s\S]{0,400}renderInflace\(\)/.test(src['chytre.js']));

console.log(`\n${bad ? '❌' : '✅'} v12.59: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
