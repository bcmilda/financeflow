// FinanceFlow · smoke test · v12.53 (S29) · skener čárových kódů: výběr kamery, 2× přiblížení, zvýraznění, ruční zadání
// Negativní kontrola: na v12.52 padá (eanZvyrazni, eanRucne, eanZadniKamery neexistují).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const src = fs.readFileSync(najdi('ean-sken.js', '../js/ean-sken.js'), 'utf8');
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = n => { const i = src.search(new RegExp('(async )?function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };

console.log('── zvýraznění obrazu ──');
const Z = {}; vm.createContext(Z); vm.runInContext(grab('eanZvyrazni') + grab('eanZadniKamery') + grab('eanKontrola'), Z);
//  modré čáry (R 40) na stříbrné fólii (R 215), uprostřed odlesk 85 % → čára R≈223, fólie R≈249 (rozdíl jen 26)
const W = 640, H = 40, px = new Uint8ClampedArray(W * H * 4), cara = x => Math.floor(x / 4) % 2 === 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = Math.exp(-Math.pow((x / W - 0.55) / 0.12, 2)) * 0.85, r = cara(x) ? 40 : 215, j = (y * W + x) * 4;
  px[j] = r + (255 - r) * g; px[j + 1] = (cara(x) ? 70 : 220); px[j + 2] = cara(x) ? 200 : 230; px[j + 3] = 255; }
const xs = Math.round(W * 0.55), pred = [px[(10 * W + xs - (cara(xs) ? 0 : 4)) * 4], px[(10 * W + xs + (cara(xs) ? 4 : 0)) * 4]];
Z.eanZvyrazni(px, W, H);
const po = x0 => { let c = [], f = []; for (let x = x0; x < x0 + 32; x++) (cara(x) ? c : f).push(px[(10 * W + x) * 4]); return [Math.max(...c), Math.min(...f)]; };
const [cMax, fMin] = po(xs - 16), [cMax2, fMin2] = po(40);
t('před zvýrazněním je v odlesku rozdíl čára/fólie malý', Math.abs(pred[0] - pred[1]) < 40, pred);
t('po zvýraznění je v odlesku rozdíl čára/fólie aspoň 90 úrovní (dřív 26) – místní kontrast', fMin - cMax >= 90 && fMin > 200, [cMax, fMin]);
t('mimo odlesk zůstává kód čitelný', cMax2 < 60 && fMin2 > 200, [cMax2, fMin2]);
t('výstup je šedý (R = G = B)', px[4000] === px[4001] && px[4001] === px[4002]);

console.log('── kamera ──');
const dev = [{ kind: 'audioinput', label: 'mic' }, { kind: 'videoinput', label: 'camera2 1, facing front', deviceId: 'f' }, { kind: 'videoinput', label: 'camera2 0, facing back', deviceId: 'b0' }, { kind: 'videoinput', label: 'camera2 2, facing back', deviceId: 'b2' }];
t('zadní kamery se vyberou podle popisku', Z.eanZadniKamery(dev).map(d => d.deviceId).join() === 'b0,b2');
t('bez popisků (před povolením) se vrátí všechny kamery', Z.eanZadniKamery([{ kind: 'videoinput', label: '', deviceId: 'x' }, { kind: 'videoinput', label: '', deviceId: 'y' }]).length === 2);
t('žádá se 1920×1080 a kamera, která umí průběžně ostřit', /width: \{ ideal: 1920 \}, height: \{ ideal: 1080 \}/.test(src) && /!_eanUmiOstrit\(_eanStav\.stream\) && _eanStav\.kamery\.length > 1/.test(src) && /localStorage\.setItem\('ff_eanKamera'/.test(src));
t('start na 2× přiblížení, klepnutí do obrazu ostří, tlačítko 🔄 Kamera', /const z = Math\.min\(c\.zoom\.max, 2\);/.test(src) && /id="eanVideo" playsinline muted onclick="eanZaostri\(\)"/.test(src) && /id="eanKameraDalsi"[^>]*onclick="eanDalsiKamera\(\)"/.test(src));
t('živé čtení: vestavěná čtečka + výřez rámečku přes eanCtiPlatno + druhá čtečka na pozadí', /async function eanSmyckaZive/.test(src) && /const kod = await eanCtiPlatno\(cv, false\);/.test(src) && /eanNactiZxing\(\);\s*\n\s*eanZprava\('Namiř kameru/.test(src) && !/eanSmyckaNativni/.test(src));
t('po 9 s bez úspěchu přijde rada (oddal, zaostři, jiná kamera, číslo ručně)', /Date\.now\(\) - _eanStav\.start > 9000/.test(src) && /Oddal telefon/.test(src));

console.log('── fotka a ruční zadání ──');
t('fotka: obě čtečky i zvýrazněný obraz; při neúspěchu náhled fotky a výzva opsat číslo', /return await eanCtiPlatno\(cv, false\);/.test(src) && /eanFotoNahled\(URL\.createObjectURL\(soubor\)\)/.test(src) && /Opiš číslo pod čarami/.test(src));
t('pole pro ruční zadání je v okně skeneru', /id="eanRucneVstup" type="text" inputmode="numeric"/.test(src) && /onclick="eanRucne\(\)">Použít/.test(src));
const el = { value: '', focus() { el.fok = true; } }; let nalezen = null, zprava = null, stop = 0;
const Rr = { document: { getElementById: id => id === 'eanRucneVstup' ? el : null }, escHtml: x => x, eanZprava: (m, ch) => { zprava = [m, ch]; }, eanStopKamery: () => { stop++; }, eanFotoNahled() {}, eanNalezen: k => { nalezen = k; }, String };
vm.createContext(Rr); vm.runInContext(grab('eanKontrola') + grab('eanRucne'), Rr);
el.value = '8594000785058'; Rr.eanRucne();
t('překlep (špatná kontrolní číslice) se odmítne s vysvětlením', nalezen === null && zprava && zprava[1] === true && /nesedí/.test(zprava[0]));
el.value = '8 594000 785057'; Rr.eanRucne();
t('správné číslo i s mezerami se použije (máslo z Milanovy fotky)', nalezen === '8594000785057' && stop === 1 && el.value === '');
el.value = '96385074'; nalezen = null; Rr.eanRucne();
t('EAN-8 se použije', nalezen === '96385074');
el.value = ''; nalezen = null; Rr.eanRucne();
t('prázdné pole nic neodešle', nalezen === null);

console.log(`\n${ok} OK, ${bad} chyb`); process.exit(bad ? 1 : 0);
