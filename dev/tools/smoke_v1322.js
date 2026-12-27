// FinanceFlow · v13.22 · smoke_v1322.js · 2026-12-21
//  Víc pojmenovaných nákupních seznamů (Milan: „seznam Cukroví“).
const fs = require('fs'), path = require('path'), vm = require('vm');
const najdi = (a, b) => [path.join(__dirname, a), path.join(__dirname, b)].find(f => fs.existsSync(f));
const nk = fs.readFileSync(najdi('nakup.js', '../js/nakup.js'), 'utf8');
const html = fs.readFileSync(najdi('app.html', '../app.html'), 'utf8');
let ok = 0, ko = 0; const t = (n, c, x) => { if (c) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n, x !== undefined ? JSON.stringify(x) : ''); } };
const od = nk.indexOf("const NAKUP_HLAVNI"), po = nk.indexOf('Object.assign(window, { nakupSeznamy');
let prompty = [], potvrdit = true, ulozeno = 0, vykresleno = 0;
const LS = {};
const ctx = { console, String, JSON, Date, viewingUid: null, S: { uiCfg: {}, nakupList: [{ id: 'a', name: 'Mléko' }, { id: 'b', name: 'Chléb', inCart: true }] },
  localStorage: { getItem: k => LS[k] || null, setItem: (k, v) => { LS[k] = v; } },
  prompt: () => prompty.shift(), confirm: () => potvrdit, save: () => { ulozeno++; }, showToast: () => {}, escHtml: x => String(x).replace(/</g, '&lt;'),
  uid: (() => { let i = 0; return () => 'x' + (++i); })() };
ctx.getData = () => ctx.S; ctx.renderNakupSeznam = () => { vykresleno++; }; ctx.window = {};
vm.createContext(ctx);
vm.runInContext(nk.slice(od, po).replace(/^const NAKUP_HLAVNI/, 'var NAKUP_HLAVNI').replace(/\nlet _nakupSeznam/, '\nvar _nakupSeznam') + '\nvar _nakupFilter="all";', ctx);
t('bez seznamů jen hlavní, dosavadní položky v něm', ctx.nakupSeznamy().length === 1 && ctx.nakupVSeznamu(ctx.S.nakupList, 'hlavni').length === 2);
prompty = ['Cukroví'];
ctx.nakupNovySeznam();
const c = ctx.S.uiCfg.nakupSeznamy[0];
t('➕ Nový seznam „Cukroví“ se uloží a otevře', c && c.nazev === 'Cukroví' && ctx.nakupAktivniSeznam() === c.id && LS.ff_nakupSeznam === c.id && ulozeno === 1);
ctx.S.nakupList.push({ id: 'c', name: 'Mouka', seznam: c.id }, { id: 'd', name: 'Máslo', seznam: c.id });
t('položky se dělí podle seznamu', ctx.nakupVSeznamu(ctx.S.nakupList, c.id).map(i => i.name).join() === 'Mouka,Máslo' && ctx.nakupVSeznamu(ctx.S.nakupList, 'hlavni').length === 2);
const h = ctx.nakupSeznamyHTML(ctx.S);
t('záložky s počty (zbývá/celkem) a nadpis otevřeného seznamu', /🛒 Nákupní seznam <span style="opacity:\.7">1\/2<\/span>/.test(h) && /📝 Cukroví <span style="opacity:\.7">2<\/span>/.test(h) && /font-weight:800;color:var\(--text\)">📝 Cukroví<\/span>/.test(h), h);
prompty = ['Vánoční <b>cukroví</b>'];
ctx.nakupPrejmenujSeznam(c.id);
t('přejmenování (HTML znaky pryč)', ctx.S.uiCfg.nakupSeznamy[0].nazev === 'Vánoční bcukroví/b');
prompty = ['Hlavní nákup']; ctx.nakupPrejmenujSeznam('hlavni');
t('přejmenovat jde i hlavní seznam', ctx.nakupSeznamy()[0].nazev === 'Hlavní nákup');
potvrdit = false; ctx.nakupSmazSeznam(c.id);
t('smazání se ptá (Zrušit = nic)', ctx.S.uiCfg.nakupSeznamy.length === 1 && ctx.S.nakupList.length === 4);
potvrdit = true; ctx.nakupSmazSeznam(c.id);
t('smazání odstraní seznam i jeho položky, otevře hlavní', !ctx.S.uiCfg.nakupSeznamy.length && ctx.S.nakupList.map(i => i.id).join() === 'a,b' && ctx.nakupAktivniSeznam() === 'hlavni');
ctx.nakupSmazSeznam('hlavni');
t('hlavní seznam smazat nejde', ctx.S.nakupList.length === 2);
ctx.S.uiCfg.nakupSeznamy = [{ id: "x');alert(1);('", nazev: 'zlý' }];
t('podivné id seznamu (sdílená data) se ignoruje', ctx.nakupSeznamy().length === 1);
console.log('── napojení ──');
t('stránka ukazuje jen otevřený seznam', /_nakupItems = nakupVSeznamu\(D\.nakupList, _akt\);/.test(nk) && /el\.innerHTML = `\$\{nakupSeznamyHTML\(D\)\}/.test(nk));
t('nová položka do otevřeného seznamu, úprava nechá seznam i „v košíku“', /if \(sz !== NAKUP_HLAVNI\) obj\.seznam = sz;/.test(nk) && /if \(pred && pred\.inCart\) obj\.inCart = true;/.test(nk));
t('Vysypat košík jen v otevřeném seznamu', /i\.inCart && nakupSeznamPolozky\(i\) === _akt\) \{ i\.inCart = false;/.test(nk));
t('okno položky má výběr Seznam (přesun mezi seznamy)', /id="nakupItemSeznamBox"[^>]*><label>Seznam<\/label><select class="fi" id="nakupItemSeznam">/.test(html));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
