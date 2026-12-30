// FinanceFlow · smoke test · v12.91 · anglická kostra aplikace (i18n.js), bez slovenštiny,
//  úvodní nastavení „Hotovo / Nechat na později", obnova ze souboru, ukázková data pro review účet
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = f => { const a = path.join(__dirname, path.basename(f)); return fs.readFileSync(fs.existsSync(a) ? a : path.join(__dirname, '..', f), 'utf8'); };
const E = f => fs.existsSync(path.join(__dirname, path.basename(f))) || fs.existsSync(path.join(__dirname, '..', f));
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) { ok++; console.log('  ✅', n); } else { bad++; console.log('  ❌', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const vyber = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) return ''; let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };

const HT = R('app.html'), PR = R('js/premium.js'), ON = R('js/onboarding.js'), ST = R('js/settings.js'), AP = R('js/app.js');

console.log('── i18n.js: slovník a překlad ──');
t('i18n.js existuje a je načtený v app.html (s hashem verze)', E('js/i18n.js') && /<script src="js\/i18n\.js\?v=[0-9a-f]{16}"/.test(HT));
const I = E('js/i18n.js') ? R('js/i18n.js') : '';
const c = { console, Object, RegExp, Set, WeakMap, _settings: { lang: 'en' } }; vm.createContext(c);
try { vm.runInContext(I, c); } catch (e) { t('i18n.js jde spustit bez DOM', false, e.message); }
const P = s => (typeof c.i18nPreloz === 'function') ? c.i18nPreloz(s) : null;
t('celý text: „ Transakce" → „ Transactions" (mezera před zůstane)', P(' Transakce') === ' Transactions', P(' Transakce'));
t('úvodní emoji a dvojtečka zůstanou: „💳 Výchozí typ platby:" → „💳 Default payment type:"', P('💳 Výchozí typ platby:') === '💳 Default payment type:', P('💳 Výchozí typ platby:'));
t('zalomený text se porovná se sjednocenými mezerami', P('Pár rychlých otázek, ať se aplikace od začátku chová podle tebe.\n   Všechno můžeš kdykoli změnit v Nastavení.') !== null);
t('vzor: „Prosinec 2026" → „December 2026", „5. den v měsíci" → „Day 5 of the month"', P('Prosinec 2026') === 'December 2026' && P('5. den v měsíci') === 'Day 5 of the month');
t('NEGATIVNÍ: neznámý text zůstane (null), žádné překlady po slovech', P('Tohle ve slovníku není') === null && P('Rohlík 43g') === null);
t('NEGATIVNÍ: čísla a částky se nepřekládají', P('1 234 Kč') === null && P('42') === null);
//  každá položka menu v app.html má překlad
const nav = [...HT.matchAll(/<div class="nav-item[^"]*"[^>]*><span class="nav-icon">[^<]*<\/span>\s*([^<]+)/g)].map(m => m[1].trim()).filter(x => x && x !== 'Admin panel');
const bezPrekladu = nav.filter(x => P(x) === null && x !== 'Dashboard' && x !== 'Bank' && x !== 'Tracker' && x !== 'Report');
t(`všech ${nav.length} položek menu má anglický překlad`, nav.length > 30 && !bezPrekladu.length, bezPrekladu);
//  úvodní tabulka, Nastavení → Lokalizace a hlavní tlačítka
const klic = ['Hotovo', 'Nechat na později', 'Otevřít úvodní nastavení', 'Výchozí měna', 'Formát data', 'Frekvence výplaty', 'Den výplaty', 'Máš aktivní půjčku nebo hypotéku?', 'Uložit', 'Zrušit', 'Přidat transakci', 'Zůstatek', 'Celkový dluh', 'Moje úspory a investice', 'Leden', 'Prosinec', 'Jídlo & Nákupy', 'Bydlení'];
t('kostra: úvodní tabulka, Nastavení, Dashboard, měsíce a kategorie jsou ve slovníku', klic.every(k => P(k) !== null), klic.filter(k => P(k) === null));
let SL = {}; try { SL = vm.runInContext('I18N_EN', c); } catch (e) {}
t('slovník je velký (kostra > 1 000 textů) a bez prázdných překladů', Object.keys(SL).length > 1000 && Object.values(SL).every(v => typeof v === 'string' && v.trim()), Object.keys(SL).length);
t('nepřekládá textarea/script/style ani [data-no-i18n] a [contenteditable]', /\['SCRIPT', 'STYLE', 'TEXTAREA'/.test(I) && /\[data-no-i18n\],\[contenteditable="true"\]/.test(I));
t('návrat na češtinu vrací originál (WeakMap cs/en) a observer se odpojí', /function i18nObnovCestinu/.test(I) && /_i18nMO\.disconnect\(\)/.test(I));
t('applyLanguage() volá i18nPrepni(lang)', /if \(typeof i18nPrepni === 'function'\) i18nPrepni\(lang\);/.test(vyber(PR, 'applyLanguage')));

console.log('── slovenština odstraněna ──');
t('TRANSLATIONS nemá sk, onboarding ani Nastavení nenabízí Slovenčinu', !/\bsk: \{/.test(PR) && !/Slovenčina/.test(ON) && !/Slovenčina/.test(ST));
t('uložené lang "sk" (nebo cokoli neznámého) se přepne na češtinu', /if \(_settings\.lang && !TRANSLATIONS\[_settings\.lang\]\) _settings\.lang = 'cs';/.test(vyber(PR, 'applyLanguage')));
t('toast po uložení nastavení už nemá slovenskou větev', !/Nastavenia uložené/.test(PR));

console.log('── úvodní nastavení: Hotovo / Nechat na později ──');
t('tlačítka v app.html: „Nechat na později" (onboardingSkip) a „Hotovo" (onboardingSave)', />Nechat na později<\/button>/.test(HT) && /onclick="onboardingSave\(\)"[^>]*>Hotovo<\/button>/.test(HT) && !/Přeskočit, nastavím později/.test(HT));
const o = { console, viewingUid: null, _settings: {}, S: { wallets: [] }, otevreno: 0, ulozeno: 0, document: { getElementById: () => null }, window: {} };
o.window = o; vm.createContext(o);
vm.runInContext(ON.replace(/window\.previewOnboarding = openOnboardingModal;[\s\S]*$/, '') + '\nopenOnboardingModal = function(){ otevreno++; };\n_persistOnboardingSettings = function(){ ulozeno++; };\ncloseModal = function(){};', o);
o._settings = { lang: 'cs' };
o.onboardingSkip();
t('Nechat na později → onboardingLater=true, onboardingDone=false, uloží se', o._settings.onboardingLater === true && o._settings.onboardingDone === false && o.ulozeno === 1, o._settings);
o.maybeShowOnboarding(false);
t('při dalším spuštění se tabulka ukáže znovu (i u existujícího účtu)', o.otevreno === 1);
o.maybeShowOnboarding(false);
t('…ale jen jednou za načtení stránky', o.otevreno === 1);
o.document = { getElementById: id => ({ onbLang: { value: 'en' }, onbCurrency: { value: 'CZK' } })[id] || null };
o.onboardingSave();
t('Hotovo → onboardingLater=false, onboardingDone=true', o._settings.onboardingLater === false && o._settings.onboardingDone === true && o._settings.lang === 'en');
const o2 = { console, viewingUid: null, _settings: { onboardingDone: true }, otevreno: 0, document: { getElementById: () => null }, window: {} };
vm.createContext(o2); vm.runInContext(ON.replace(/window\.previewOnboarding = openOnboardingModal;[\s\S]*$/, '') + '\nopenOnboardingModal = function(){ otevreno++; };', o2);
o2.maybeShowOnboarding(false);
t('NEGATIVNÍ: po Hotovo se sama neukáže', o2.otevreno === 0);
t('výběr jazyka v tabulce se projeví hned (onbJazykNahled → applyLanguage)', /id="onbLang" onchange="onbJazykNahled\(this\.value\)"/.test(ON) && /function onbJazykNahled\(lang\)[\s\S]{0,200}applyLanguage\(\)/.test(ON));
t('Nastavení → Lokalizace má tlačítko „👋 Otevřít úvodní nastavení"', /onclick="openOnboardingModal\(\)">👋 Otevřít úvodní nastavení<\/button>/.test(ST));

console.log('── obnova ze souboru (Nastavení → Automatické zálohy) ──');
t('backupRestore z cloudu i ze souboru jdou jednou cestou _backupObnovZJson', /return await _backupObnovZJson\(rec\.json\);/.test(vyber(AP, 'backupRestore')) && /return await _backupObnovZJson\(text\);/.test(vyber(AP, 'backupRestoreSoubor')));
t('obnova ze souboru: pojistka „pred-obnovou", plný zápis (vynutPlny), kontrola tvaru', /'pred-obnovou'/.test(vyber(AP, '_backupObnovZJson')) && /_dw\.vynutPlny = true;/.test(vyber(AP, '_backupObnovZJson')) && /Array\.isArray\(parsed\.transactions\)/.test(vyber(AP, '_backupObnovZJson')));
t('soubor bez zvoleného měsíce nechá otevřený měsíc', /if \(typeof S\.curMonth !== 'number'\)/.test(vyber(AP, '_backupObnovZJson')));
t('tlačítko „📂 Obnovit ze souboru" + potvrzení před přepsáním', /📂 Obnovit ze souboru<input type="file" accept="\.json,application\/json"/.test(ST) && /confirm\(`Obnovit data ze souboru/.test(vyber(ST, 'doBackupRestoreSoubor')));

console.log('── ukázková data (tools/demo_data.js) ──');
let D = null;
try { D = require(path.join(__dirname, fs.existsSync(path.join(__dirname, 'demo_data.js')) ? 'demo_data.js' : '../tools/demo_data.js')).vysledek; } catch (e) { t('demo_data.js jde spustit', false, e.message); }
if (D) {
  const cats = new Set(D.categories.map(x => x.id)), wal = new Set(D.wallets.map(x => x.id));
  t('tvar zálohy: transakce, kategorie, peněženky, půjčka, aktivum, účtenky, šablony, projekt, narozeniny, cíl', D.transactions.length > 60 && D.categories.length > 40 && D.wallets.length === 3 && D.debts.length === 1 && D.assets.length >= 1 && D.receipts.length >= 4 && D.sablony.length >= 3 && D.projects.length === 1 && D.birthdays.length >= 1 && D.wishes.some(w => w.isGoal));
  t('každá transakce má existující kategorii a peněženku', D.transactions.every(x => (x.catId === 'transfer' || cats.has(x.catId)) && wal.has(x.wallet)), D.transactions.filter(x => !(x.catId === 'transfer' || cats.has(x.catId)) || !wal.has(x.wallet)).slice(0, 2));
  t('splátky patří k demo půjčce, projekt k projektu', D.transactions.filter(x => x.debtId).every(x => x.debtId === D.debts[0].id) && D.transactions.filter(x => x.projectId).every(x => x.projectId === D.projects[0].id) && D.transactions.filter(x => x.debtId).length === 3);
  t('každá účtenka má svou transakci (receiptAddedAt = addedAt, stejná částka)', D.receipts.every(r => D.transactions.some(x => x.receiptAddedAt === r.addedAt && Math.abs(x.amount - r.total) < 0.01)));
  const rohlik = D.receipts.map(r => r.items.find(i => i.name === 'Rohlík 43g')).filter(Boolean);
  t('stejné položky ve 3+ nákupech (rozpětí cen, Zdražování)', rohlik.length >= 3);
  t('ID transakcí jsou čísla a jedinečná', D.transactions.every(x => typeof x.id === 'number') && new Set(D.transactions.map(x => x.id)).size === D.transactions.length);
  t('půjčka: zbytek ke dni + splátkový kalendář', D.debts[0].zbyvaKeDni && D.debts[0].zbyvaKeDni.castka > 0 && D.debts[0].schedule.length > 10 && D.debts[0].remaining < D.debts[0].zbyvaKeDni.castka);
  t('šablony zapsané do konce minulého měsíce (po obnově nevzniknou duplicity)', D.sablony.every(s => s.zapsanoDo && s.auto === true));
  const vse = JSON.stringify(D);
  t('NEGATIVNÍ: žádné skutečné osobní údaje (e-mail, jméno provozovatele)', !/@|Migdal|bc\.milda/i.test(vse));
  t('výsledek jde serializovat a projde kontrolou obnovy (pole transactions)', Array.isArray(JSON.parse(vse).transactions));
}

console.log(`\n${ok} ✅ · ${bad} ❌`);
process.exit(bad ? 1 : 0);
