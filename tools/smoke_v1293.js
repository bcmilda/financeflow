// FinanceFlow · smoke test · v12.93 · Podezřelé: podobná částka (do 2 %, max. 150 Kč) + shoda v % se semaforem;
//  výživa: obecný název z názvu i u položky z Mapy bez obecného názvu; „pecen“ → chléb
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

console.log('── Podezřelé: podobná částka ──');
const DU = R('js/duplicates.js');
const c = { console, Math, Date, fmt: x => String(Math.round(x)), S: { uiCfg: {} } }; c.window = c; vm.createContext(c);
vm.runInContext(DU, c);
const tx = (id, type, date, amount, catId, name, note) => ({ id, type, date, amount, catId, name, note: note || '' });
const pary = list => c.dupPary(list).map(p => ({ a: p.a.id, b: p.b.id, type: p.type, score: p.score, reason: p.reason }));
let P = pary([tx(1, 'income', '2026-11-09', 28415, 'cat7', 'Platba z účtu 1234567890/0800'), tx(2, 'income', '2026-11-09', 28409, 'cat7', 'Výplata')]);
t('výplata 28 415 × 28 409 ve stejný den a kategorii → podezřelý pár „Podobná částka“', P.length === 1 && P[0].type === 'podobna', P);
t('… a semafor 🔴 (95 % – skoro jistě duplikát)', P[0] && c.dupSemafor(P[0].score).ikona === '🔴' && c.dupSemafor(P[0].score).pct === 95, P[0] && c.dupSemafor(P[0].score));
P = pary([tx(1, 'income', '2026-11-09', 28415, 'cat7', 'A'), tx(2, 'income', '2026-11-10', 28409, 'cat7', 'B')]);
t('vedlejší den → nižší shoda (🟠 85 %)', P.length === 1 && c.dupSemafor(P[0].score).ikona === '🟠' && c.dupSemafor(P[0].score).pct === 85, P);
t('stejná částka, stejný den a kategorie → dál 🔴 Přesný duplikát 100 %', (P = pary([tx(1, 'expense', '2026-11-04', 215, 'cat1', 'Groh'), tx(2, 'expense', '2026-11-04', 215, 'cat1', 'Řeznictví')]), P.length === 1 && P[0].type === 'exact' && c.dupSemafor(P[0].score).pct === 100), P);
t('NEGATIVNÍ: dva nákupy téhož dne s jinou částkou (312 × 845) → nic', pary([tx(3, 'expense', '2026-11-09', 312, 'cat1', 'Albert'), tx(4, 'expense', '2026-11-09', 845, 'cat1', 'Lidl')]).length === 0);
t('NEGATIVNÍ: rozdíl nad 2 % (1 000 × 1 030) → nic', pary([tx(3, 'expense', '2026-11-09', 1000, 'cat1', 'A'), tx(4, 'expense', '2026-11-09', 1030, 'cat1', 'B')]).length === 0);
t('NEGATIVNÍ: rozdíl nad 150 Kč i pod 2 % (10 000 × 10 190) → nic', pary([tx(3, 'expense', '2026-11-09', 10000, 'cat1', 'A'), tx(4, 'expense', '2026-11-09', 10190, 'cat1', 'B')]).length === 0);
t('NEGATIVNÍ: jiná kategorie → nic', pary([tx(3, 'expense', '2026-11-09', 1000, 'cat1', 'A'), tx(4, 'expense', '2026-11-09', 1010, 'cat5', 'B')]).length === 0);
t('NEGATIVNÍ: 2 dny od sebe → nic', pary([tx(3, 'expense', '2026-11-09', 1000, 'cat1', 'A'), tx(4, 'expense', '2026-11-11', 1010, 'cat1', 'B')]).length === 0);
t('NEGATIVNÍ: dvě platby téže šablony → nic', pary([tx(3, 'expense', '2026-11-09', 1000, 'cat3', 'Nájem', 'Auto-šablona: Nájem'), tx(4, 'expense', '2026-11-10', 1010, 'cat3', 'Nájem', 'Auto-šablona: Nájem')]).length === 0);
t('NEGATIVNÍ: příjem × výdaj → nic', pary([tx(3, 'income', '2026-11-09', 1000, 'cat1', 'A'), tx(4, 'expense', '2026-11-09', 1005, 'cat1', 'B')]).length === 0);
t('semafor: 90 % a víc 🔴 · 70–89 % 🟠 · pod 70 % 🟡', c.dupSemafor(0.9).ikona === '🔴' && c.dupSemafor(0.89).ikona === '🟠' && c.dupSemafor(0.7).ikona === '🟠' && c.dupSemafor(0.69).ikona === '🟡');
t('štítek v řádku ukazuje shodu v % se semaforem, okno Detail i přehled Všechny měsíce také', /\$\{sem\.ikona\} \$\{lbl\.label\} · <span style="color:\$\{sem\.barva\}">\$\{sem\.pct\} %<\/span>/.test(vyber(DU, 'buildDupBadge')) && /\$\{sem\.ikona\} \$\{sem\.pct\} %/.test(vyber(DU, 'openDupDetail')) && /dupSemafor\(p\.score\)\.pct/.test(vyber(DU, 'dupVseKresli')) && /podobna: \['🟠', 'Podobná částka'/.test(DU));

console.log('── výživa: obecný název i bez Mapy ──');
const NU = R('js/nutri.js');
const n = { console, NUTRI_JISTOTA: null };
vm.createContext(n);
vm.runInContext('const NUTRI_JISTOTA = ' + (NU.match(/const NUTRI_JISTOTA = ([^;]+);/) || [, '[]'])[1] + ';\n' + vyber(NU, '_nutriTaxInfo') + '\n' + vyber(NU, 'nutriTaxPolozky')
  + `\nvar rpMapaNavrh = (name) => name === 'Paprika na leco 1kg' ? { catId: 'cat1', tax: null } : null;
     var taxNavrh = (name) => /paprika/i.test(name) ? { info: { id: 'paprika', podId: 'zelenina' }, jistota: 'slova' } : /xyz/.test(name) ? { info: { id: 'x' }, jistota: 'slabe' } : null;`, n);
t('položka v Mapě bez obecného názvu („Paprika na leco 1kg“) → obecný název paprika z názvu', n.nutriTaxPolozky({ name: 'Paprika na leco 1kg' }) === 'paprika');
t('NEGATIVNÍ: slabý odhad se nepoužije', n.nutriTaxPolozky({ name: 'xyz' }) === null);
t('nebalené (🥕) bere obecný název stejnou cestou', /const t = _nutriTaxInfo\(it, D\);/.test(vyber(NU, 'nutriNebalene')));

console.log('── taxonomie: „pecen“ ──');
const TX = JSON.parse(R('data/taxonomie.json'));
t('past „pecen“ → chléb, verze taxonomie 1.6 a nová adresa (cache)', TX.pasti.pecen === 'chléb' && TX.meta.verze === '1.6' && /taxonomie\.json\?v=1\.6-20261202/.test(R('js/taxonomie.js')));

console.log(`\n${ok} ✅ · ${bad} ❌`);
process.exit(bad ? 1 : 0);
