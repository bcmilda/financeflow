// FinanceFlow · smoke_v1326.js
// S31 (v13.26): Finanční obraz → „Z čeho se dnešní skóre skládá“ – čitelnost a srozumitelnost (Milan 28. 12.)
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync([path.join(__dirname, 'projects.js'), path.join(__dirname, '../js/projects.js')].find(p => fs.existsSync(p)), 'utf8');
let ok = 0, ko = 0; const t = (n, p, x) => { if (p) { ok++; console.log('  ✅ ' + n); } else { ko++; console.log('  ❌ ' + n + (x === undefined ? '' : ' → ' + JSON.stringify(x))); } };
const S = { curMonth: 11, curYear: 2026 };
const c = { console, S, escHtml: x => String(x).replace(/</g, '&lt;'), fmtB: String, CZ_M: Array(12).fill('Měsíc'), computeObrazV1: () => null }; vm.createContext(c);
vm.runInContext(src.slice(src.indexOf('const OBRAZ_HIST_MAX'), src.indexOf('function renderObraz() {')).replace(/^const /, 'var ') + ';this.K=_obrazV1Card;this.P=obrazV1Prispevky;', c);
const Z = { label: 'x', emoji: '', color: '#fff' };
const v = { hodnota: 151, zaklad: 100, bonus: 6, bonusDetail: { prumer: 11 }, mesicu: 6, pokryti: 45, chybi: ['Styl', 'Jmění'], znamka: Z, slozky: [
  { klic: 'prijem', nazev: 'Příjem', vaha: 30, avail: true, sub: 100, detail: { avail: true, sub: 100, okno: 4, rust: 19.2, hruby: 57.7, realny: 55.7, popisInflace: 'r' } },
  { klic: 'styl', nazev: 'Styl', vaha: 25, avail: false, duvod: 'Důvod stylu' }, { klic: 'jmeni', nazev: 'Jmění', vaha: 30, avail: false, duvod: 'Důvod jmění' },
  { klic: 'koncentrace', nazev: 'Koncentrace', vaha: 15, avail: true, sub: 100, detail: { avail: true, sub: 100, podil: 19, kategorie: 'Nákupy <b>' } }] };
const h = c.K({}, 6, '', v, [{ m: 11, y: 2026, zpet: 0, hodnota: 151, pokryti: 45, znamka: Z }]), txt = h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
t('Milanův případ od v13.28: 100 + 30 + 15 + 6 = 151 (nezměřené = 0, váha se nepřenáší)', c.P(v).prijem.body === 30 && c.P(v).koncentrace.body === 15);
t('místo „nejvýš ±33“ je vpravo váha', /váha 30 %/.test(txt) && /váha 15 %/.test(txt) && !/nejvýš ±/.test(txt), txt);
t('vysvětlení, co váha znamená', /váha 30 % = od −30 do \+30/.test(txt));
t('mezi znaménkem a číslem je mezera', />\+<span style="margin-left:\.22em">15</.test(h));
t('kategorie má vlastní barvu a je ošetřená', /<b class="obraz-kat" style="color:#fcd34d">Nákupy &lt;b><\/b>/.test(h));
t('pruhy přes celou šířku (bez 560 px)', !/max-width:560px/.test(h));
t('důvody „nezměřeno“ mají podklad a světlejší písmo', /color:#d3d8e8;background:var\(--surface3\)[^>]*>Důvod stylu</.test(h));
t('u příjmu je vidět, z čeho roční tempo vzniklo', /za poslední 4 měs\. proti předchozím 4 měs\.: \+19,2 % · přepočteno na rok a po odečtení inflace \+55,7 %/.test(txt), txt);
t('nezměřené: váha je vidět, 0 bodů, na ostatní se nepřenáší', /váha 25 % · nezměřeno 0/.test(txt) && /v součtu mají 0 bodů a na ostatní složky se jejich váha nepřenáší/.test(txt), txt);
t('součet: větší než čísla složek a pod plnou čarou', /id="obrazSoucet"[^>]*border-top:2px solid #a8aec8/.test(h) && /font-size:1\.9rem[^>]*>151</.test(h));
console.log(`\nVýsledek: ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
