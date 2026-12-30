// FinanceFlow · smoke test · v12.67 (S29) · Milan 22. 11.: filtr Transakcí bez „?“ a podkategorie až po kategorii,
// Do výplaty nestejné karty, nízký graf Den po dni, malé desky Deníku na PC, dlouhá výplatnice v Historii.
// Negativní kontrola: na v12.66 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const ui = R('ui.js', '../js/ui.js'), pr = R('projects.js', '../js/projects.js'), vy = R('vyplatnice.js', '../js/vyplatnice.js'),
      kn = R('denik-kniha.js', '../js/denik-kniha.js'), css = R('styles.css', '../css/styles.css');

// 1) Filtr Transakcí
t('filtr kategorií nabízí „? (bez kategorie)“ i smazané kategorie z dat', /<option value="__bez">❔ \? \(bez kategorie\)<\/option>/.test(ui) && /❔ \? \(smazaná kategorie\)/.test(ui));
t('filtr „__bez“ propustí jen transakce bez kategorie', /catFilter==='__bez' \? !\(t\.catId\|\|t\.category\)/.test(ui));
t('podkategorie bez výběru kategorie: všechny z kategorií i z transakcí', /if\(!catId \|\| c\.id===catId\)/.test(ui) && /_txAll\.forEach\(t => \{ const id = t\.catId\|\|t\.category\|\|''; if\(!catId/.test(ui));
try {
  const i = ui.indexOf('const _e1 = v =>'), j = ui.indexOf("const catSel = document.getElementById('txCatFilter');", i);
  const C = { D: { categories: [{ id: 'c1', name: 'Jídlo', icon: '🍔', subs: ['Pečivo'] }, { id: 'c2', name: 'Auto', icon: '🚗', subs: ['Benzín'] }],
    transactions: [{ catId: 'c1', subcat: 'Ovoce' }, { catId: 'zmizela', subcat: 'Mzda' }, { subcat: 'Divné' }] } };
  vm.createContext(C); vm.runInContext(ui.slice(i, j) + ';this.b=buildSubs;this.cizi=_cizi;this.bez=_bezKat;', C);
  const vse = C.b('');
  t('bez kategorie jsou v nabídce podkategorie všech kategorií i z dat', ['Pečivo', 'Benzín', 'Ovoce', 'Mzda', 'Divné'].every(x => vse.includes(`>${x}<`)), vse);
  t('po výběru kategorie jen její podkategorie', C.b('c1').includes('>Pečivo<') && C.b('c1').includes('>Ovoce<') && !C.b('c1').includes('>Benzín<'));
  t('kategorie „?“: smazaná i bez kategorie', C.cizi.length === 1 && C.cizi[0] === 'zmizela' && C.bez === true && C.b('__bez').includes('>Divné<'));
} catch (e) { bad++; console.log('❌ buildSubs:', e.message); }

// 2) Radar
t('Do výplaty: všech 5 karet v jedné mřížce', /class="radar-stat-grid radar-pay-grid"/.test(pr) && !/i druhý řádek ve třech sloupcích/.test(pr) && /\.radar-pay-grid \.stat-card:nth-child\(3\)\{grid-column:auto\}/.test(css));
t('Den po dni: graf o polovinu vyšší (375 px)', /, H=375, dpr=/.test(pr));

// 3) Deník – desky rostou s šířkou PC
t('desky Deníku na PC větší (až 460 px)', /\.kn-desky\{position:relative;width:min\(84vw,max\(300px,32vw\),460px\)/.test(kn));

// 4) Výplatnice – kompaktní detail v Historii
try {
  const C = { window: {}, S: {}, fmt: x => String(x), escHtml: x => String(x).replace(/</g, '&lt;'), VYPL_POPISEK: '#aaa', VYPL_HODNOTA: '#fff',
    vyplSablona: () => ({ prijmy: [{ key: 'mzda', kod: '0100', label: 'Měsíční mzda', povaha: 'stala' }, { key: 'dovol', kod: '0700', label: 'Dovolená', povaha: 'prilezitostna' }],
      odvody: [{ key: 'zp', kod: '/350', label: 'Zdravotní pojištění', povaha: 'stala' }], srazky: [{ key: 'str', kod: '/600', label: 'Stravenky', povaha: 'stala' }], pripocty: [] }),
    vyplDopocet: () => ({ hruba: 40000, zp: 1800, sp: 2840, dan: 4110, odvody: 8750, cisty: 31250, dobirka: 30650 }) };
  vm.createContext(C); vm.runInContext(grab(vy, '_vyplE') + grab(vy, 'vyplDetailHTML'), C);
  const h = C.vyplDetailHTML({ m: '2026-10', hlavicka: { fond: 168, odprac: 160, tarif: 35000 }, prijmy: { mzda: 40000 }, odvody: {}, srazky: { str: 600 } });
  t('nahoře tabulka s čistou mzdou a částkou na účet', /Čistá<\/div>[\s\S]*31250 Kč/.test(h) && /Na účet<\/div>[\s\S]*30650 Kč/.test(h) && /Fond hodin<\/div>[\s\S]*168 h/.test(h), h.slice(0, 400));
  t('rozpad: kód + text …… částka v jednom řádku', /0100<\/span>\s*<span[^>]*>Měsíční mzda<\/span>\s*<span[^>]*>40000 Kč<\/span>/.test(h));
  t('dopočtené odvody se ukážou, prázdná nepovinná položka ne', /\/350<\/span>[\s\S]*?1800 Kč/.test(h) && !/Dovolená/.test(h));
} catch (e) { bad++; console.log('❌ vyplDetailHTML:', e.message); }
t('klik v Historii rozbalí detail, ne formulář', /onclick="vyplHistDetail\('\$\{z\.m\}'\)"/.test(vy) && /\$\{otevreny \? vyplDetailHTML\(z\) : ''\}/.test(vy));
t('formulář výplatnice: kód + text a pole v jednom řádku', /width:110px;flex:none;text-align:right/.test(vy));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
