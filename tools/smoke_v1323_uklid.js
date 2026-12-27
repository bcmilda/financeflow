// FinanceFlow · v13.23 · smoke_v1323_uklid.js · 2026-12-23
//  TODO-423: tiché chyby se hlásí, hosting bez nepořádku, archivovaná kategorie jde obnovit, projekt smazat.
const fs = require('fs'), path = require('path'), vm = require('vm');
const cesta = (...n) => n.map(x => path.join(__dirname, x)).find(f => fs.existsSync(f));
const cti = n => fs.readFileSync(cesta(n, '../js/' + n, '../' + n), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const hlp = cti('helpers.js'), st = cti('stats.js'), deb = cti('debts.js'), prj = cti('projects.js'), rc = cti('receipts.js'), ib = cti('inbox.js'), html = cti('app.html');
console.log('── A15 tiché chyby ──');
const zapsano = [], varovani = [];
const ctx = { console: { warn: (...a) => varovani.push(a[0]) }, Set, Error, String, navigator: { onLine: true }, window: { Sentry: { captureException: (e, o) => zapsano.push([e.message, o.tags.ticha, o.level]) } } };
vm.createContext(ctx);
vm.runInContext(hlp.slice(hlp.indexOf('const _ffChybyVideno'), hlp.indexOf("if (typeof window !== 'undefined') window.ffChyba = ffChyba;")) + ';this.f=ffChyba;', ctx);
ctx.f(new Error('x is not defined'), 'projects:renderObraz'); ctx.f(new Error('x is not defined'), 'projects:renderObraz');
t('chyba jde do konzole a do Sentry, každé místo jednou', zapsano.length === 1 && zapsano[0].join() === 'x is not defined,projects:renderObraz,warning' && varovani.length === 1, zapsano);
ctx.f(new Error('Failed to fetch'), 'a:b'); ctx.f({ name: 'AbortError', message: '' }, 'a:c');
t('výpadek internetu a zrušený požadavek se nehlásí', zapsano.length === 1);
for (let i = 0; i < 40; i++) ctx.f(new Error('e' + i), 'm:' + i);
t('nejvýš 15 hlášení za návštěvu', zapsano.length === 15, zapsano.length);
t('hlášení nikdy samo nespadne', (() => { try { ctx.f(null, null); ctx.f(undefined, 'z'); return true; } catch (e) { return false; } })());
const jsDir = cesta('../js'); let hlasi = 0;
if (jsDir) fs.readdirSync(jsDir).filter(f => f.endsWith('.js') && f !== 'ad' + 'min.js').forEach(f => { hlasi += (fs.readFileSync(path.join(jsDir, f), 'utf8').match(/typeof ffChyba==='function'\)ffChyba\(/g) || []).length; });
t('zapojeno ve víc než 150 místech', !jsDir || hlasi > 150, hlasi);
t('Finanční radar: věta o známých platbách už nepadá', /const _eomKonec = new Date\(S\.curYear, S\.curMonth\+1, 0, 23, 59, 59\);/.test(prj) && !/_known = budItems[^\n]*d<=eomDate/.test(prj));
console.log('── archivované kategorie a projekty ──');
t('Kategorie: sekce 📦 Archivované s tlačítkem Obnovit', /id="catArchiv"/.test(st) && /onclick="unarchiveCat\('\$\{c\.id\}'\)"/.test(st) && /\+ archivHTML;/.test(st));
t('archivovaná není v nabídce transakce, účtenky ani Doručených', /\(!c\.archived \|\| c\.id === selCatId\)/.test(deb) && /&&\(!c\.archived\|\|r\.items\.some/.test(rc) && (ib.match(/&& !c\.archived\)/g) || []).length === 2);
t('šipky ▲▼ přeskočí archivované', (st.match(/if\(!cats\[k\]\.archived&&_catSection/g) || []).length === 2);
t('projekt jde smazat z okna úpravy (u nového tlačítko není)', /id="projectDelBtn"[^>]*deleteProject\([^>]*style="display:none/.test(html) && /b\.style\.display=''; \}/.test(prj) && /closeModal\('modalProject'\); renderProjectGrid\(\);\n\}\n\n\/\/ Populate/.test(prj));
console.log('── A19 hosting ──');
const fb = cesta('../firebase.json', 'firebase.json');
if (fb) { const ig = JSON.parse(fs.readFileSync(fb, 'utf8')).hosting.ignore;
  t('na web nejde ai_memory, Playwrite, skills, .agents, worker, smoke.js', ['ai_memory/**', 'Playwrite/**', 'skills/**', '.agents/**', 'cloudflare-worker/**', 'js/smoke.js', 'report-nahled-*.html'].every(x => ig.includes(x)));
  t('.well-known (ověření Android appky) na web dál jde', !ig.some(x => /well-known|^\*\*\/\.\*/.test(x)));
  t('data, ikony a obrázky na web dál jdou', !ig.some(x => /^(data|icons|img|css|js)\/\*\*/.test(x))); }
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
