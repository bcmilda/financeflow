// FinanceFlow · smoke test · v12.64 (S29) · Deník jako kniha – 1. část nového konceptu
// Negativní kontrola: na v12.63 padá (žádné desky, záložky nahoře, otočení za 0,17 s, pan-y bez posunu do stran,
// křížek ve Vzhledu pod nadpisem).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } throw new Error('nedokončená ' + n); };
const sekce = (n, f) => { console.log('── ' + n + ' ──'); try { f(); } catch (e) { bad++; console.log('❌ ' + n + ':', e.message); } };
const kn = R('denik-kniha.js', '../js/denik-kniha.js');

sekce('1) zavřená kniha a PIN', () => {
  t('bez otevření se kreslí desky', /if \(knihaZamceno\(\) \|\| \(!_knihaOtevrena && !knihaJenCteni\(\)\)\) \{ el\.innerHTML = knihaObalkaHTML\(cfg, y\); return; \}/.test(kn));
  t('desky se otočí kolem hřbetu (0,8 s), pak obsah', /rotateY\(-100deg\)'.*duration: 800/.test(kn) && /_knihaOtevrena = true; _knihaObsahStr = true;/.test(kn));
  t('PIN: klávesnice na deskách, zkouší se sám od 4 číslic', /class="kn-klav"/.test(kn) && /if \(pin\.length >= 4 && cil && await knihaHash\(pin\) === cil\)/.test(kn));
  t('odchod z Deníku knihu zavře a zamkne', /function knihaPriOdchodu\(\)/.test(kn) && /if\(name!=='denik' && typeof knihaPriOdchodu==='function'\) knihaPriOdchodu\(\);/.test(R('helpers.js', '../js/helpers.js')));
  const C = { _knihaOtevrena: true, _knihaObsahStr: true, _knihaOdemceno: true, knihaCfg: () => ({ zamek: 'app' }) }; vm.createContext(C);
  vm.runInContext('var _knihaOtevrena = true, _knihaObsahStr = true, _knihaOdemceno = true;' + grab(kn, 'knihaPriOdchodu') + 'this.st = () => [_knihaOtevrena, _knihaObsahStr, _knihaOdemceno];', C);
  C.knihaPriOdchodu();
  t('po odchodu zavřená i zamčená', C.st().join() === 'false,false,false', C.st());
});

sekce('2) obsah a záložky', () => {
  const C = {}; vm.createContext(C);
  vm.runInContext(kn.slice(kn.indexOf('const KNIHA_LISTY'), kn.indexOf('//  Vzhledy knihy')) + 'this.L = KNIHA_LISTY;', C);
  t('každý list má krátký název a barvu záložky', C.L.length >= 9 && C.L.every(l => l.kr && /^#[0-9a-f]{6}$/.test(l.barva)) && C.L.map(l => l.id).join() .replace('utraty,', '') === 'mesic,tyden,cisla,ukoly,dluhy,barvy,obalky,konec,kronika');
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const kontrast = h => 1.05 / (lum(h) + .05);
  t('bílé písmo na záložkách má kontrast ≥ 4,5 : 1', C.L.every(l => kontrast(l.barva) >= 4.5), C.L.map(l => l.barva + ':' + kontrast(l.barva).toFixed(1)));
  t('záložky svisle po pravém okraji (sticky)', /\.kn-zalozky\{position:sticky;top:8px;display:flex;flex-direction:column/.test(kn) && /writing-mode:vertical-rl/.test(kn));
  t('vnitřní strana desek s obsahem: listy s čísly stránek, ohlédnutí, jiný měsíc', /function knihaVnitrniDesky\(/.test(kn) && /class="kn-ob-radek" onclick="knihaNaList\(\$\{i\}\)"/.test(kn) && /class="kn-mesice"/.test(kn));
});

sekce('3) listování za prstem a přiblížení', () => {
  t('list jde za prstem (touchmove → úhel)', /pr = Math\.max\(0, Math\.min\(1, \(dir > 0 \? -dx : dx\) \/ w\)\);\n    knihaUhel\(t, dir, pr\);/.test(kn));
  t('za třetinou (nebo rychlým švihnutím) se dotočí, jinak vrátí', /if \(pr > \.33 \|\| \(rychlost > \.55 && pr > \.1\)\)/.test(kn) && /knihaDotoc\(t, dir, pr, 0, 280,/.test(kn));
  t('tlačítkem se list otáčí 0,65 s (dřív 0,17 s)', /knihaDotoc\(t, dir, 0, 1, 650,/.test(kn) && !/duration: 170, easing: 'ease-in'/.test(kn));
  t('pod listem je vidět další stránka', /function knihaPodklad\(x(, dir)?\)/.test(kn) && /\.kn-pod\{position:absolute/.test(kn));
  t('přiblíženo dvěma prsty → posun do stran, ne listování', /knihaPriblizeno\(\) \|\| blok\(e\.target\)/.test(kn) && /\.kn-telo\.zoom\{touch-action:pan-x pan-y pinch-zoom\}/.test(kn));
  const C = { window: { visualViewport: { scale: 1.6 } } }; vm.createContext(C); vm.runInContext(grab(kn, 'knihaPriblizeno'), C);
  t('poznám přiblížení', C.knihaPriblizeno() === true && (C.window.visualViewport.scale = 1, C.knihaPriblizeno() === false));
  const U = { t: { style: {} } }; vm.createContext(U); vm.runInContext(grab(kn, 'knihaUhel'), U);
  U.knihaUhel(U.t, 1, .5);
  t('dopředu: list se otáčí kolem hřbetu (levý okraj)', U.t.style.transformOrigin === 'left center' && /rotateY\(-90deg\)/.test(U.t.style.transform), U.t.style);
});

sekce('4) křížek ve Vzhledu knihy', () => {
  t('křížek nad nadpisem, 48 px', /\.kn-papir>\.kn-x\{position:absolute!important;z-index:5\}/.test(kn) && /\.kn-x\{width:48px;height:48px/.test(kn));
});

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
