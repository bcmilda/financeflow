// FinanceFlow · smoke test · v12.69 (S29) · Milan 23. 11.: „707 Kč za 28 rohlíků?“, Cena talíře bez cukrů a tuků,
// obří grafy na PC, Zápisky k výdajům mimo papír knihy, Kalkulačky jako rozklikávací dlaždice s grafem a posuvníkem.
// Negativní kontrola: na v12.68 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const sp = R('statistika-polozek.js', '../js/statistika-polozek.js'), ch = R('chytre.js', '../js/chytre.js'), kk = R('kalkulacky.js', '../js/kalkulacky.js'),
      ob = R('obchody.js', '../js/obchody.js'), rc = R('receipts.js', '../js/receipts.js'), pj = R('projects.js', '../js/projects.js'), kn = R('denik-kniha.js', '../js/denik-kniha.js');

// 1) Statistika položek: Nákupů ≠ Ks
try {
  const C = {}; vm.createContext(C); vm.runInContext(grab(sp, 'spPolozky') + 'this.f = spPolozky;', C);
  const r = [1, 2, 3].map(i => ({ klic: 'rohlik', nazev: 'ROHLÍK', mapaI: 0, castka: 3.29 * 8, mnozstvi: 8, vazene: false, obchod: 'Penny', cenaJed: 3.29 }));
  const p = C.f(r)[0];
  t('Statistika položek: 3 nákupy po 8 rohlících = 3 nákupy, 24 kusů', p.pocet === 3 && p.kusu === 24, { pocet: p.pocet, kusu: p.kusu });
} catch (e) { bad++; console.log('❌ spPolozky:', e.message); }
t('tabulka má sloupce Nákupů i Ks a KPI Kusů', /title="Kolikrát je položka na účtenkách">Nákupů<\/th>/.test(sp) && /kpi\('Kusů'/.test(sp));

// 2) Cena talíře
try {
  const C = {}; vm.createContext(C);
  vm.runInContext(ch.slice(ch.indexOf('const CH_TALIR_Z'), ch.indexOf('const CH_TALIR_Z') + 300).split('\n')[0] + grab(ch, 'chytreTalir') + 'this.T = chytreTalir;', C);
  const P = [
    { nazev: 'Čočka červená', utrata: 40, gramy: 500, kcal: 340, bilkoviny: 24, cukry: 2, tuky: 1, sul: 0, vlaknina: 11 },
    { nazev: 'Citrony', utrata: 30, gramy: 400, kcal: 30, bilkoviny: 1, cukry: 3, tuky: 0.3, sul: 0, vlaknina: 2 },
    { nazev: 'Arašídy neloup.volne', utrata: 30, gramy: 200, kcal: 570, bilkoviny: 26, cukry: 4, tuky: 49, sul: 0, vlaknina: 8 },
    { nazev: 'Arašídy neloup. volne', utrata: 30, gramy: 200, kcal: 570, bilkoviny: 26, cukry: 4, tuky: 49, sul: 0, vlaknina: 8 },
    { nazev: 'Jupí malina 0,7l', utrata: 25, gramy: 700, kcal: 40, bilkoviny: 0, cukry: 10, tuky: 0, sul: 0, vlaknina: 0 },
  ];
  const T = C.T(P);
  t('citron (1 g bílkovin / 100 g) není v žebříčku bílkovin', !T.bilkLevne.concat(T.bilkDrahe).some(r => /Citron/.test(r.nazev)), T.bilkLevne.map(r => r.nazev));
  t('stejná potravina s jinou mezerou se nezdvojí', T.kcalLevne.filter(r => /Arašídy/.test(r.nazev)).length === 1);
  t('cukry, tuky, sůl, vláknina na 1 000 kcal + složení energie', T.na1000 && T.na1000.cukry > 0 && T.na1000.tuky > 0 && T.energie && Math.abs(T.energie.bilk + T.energie.tuky + T.energie.ostatni - 1) < 1e-9);
  t('odkud jsou cukry: Jupí na prvním místě', T.zdroje.cukry[0] && /Jupí/.test(T.zdroje.cukry[0].nazev), T.zdroje.cukry.map(r => r.nazev));
} catch (e) { bad++; console.log('❌ chytreTalir:', e.message); }
t('Cena talíře: srovnání dvou potravin a přepínač Odkud to je', /Srovnání potravin/.test(ch) && /chytreTalirNastav\('z','\$\{z\}'\)/.test(ch) && /cukry: parseFloat\(n\.cukry\)/.test(ch));

// 3) Grafy na PC nižší
t('Grafy → Obchody a Analýza účtenek: na PC dvojnásobně široký viewBox', /const W = 420 \* \(typeof innerWidth === 'number' && innerWidth >= 900 \? 2 : 1\)/.test(ob) && /const W = 340 \* \(typeof innerWidth === 'number' && innerWidth >= 900 \? 2 : 1\), H = 150/.test(rc));

// 4) Deník – Útraty na papíře
t('Zápisky k výdajům v knize jako řádky na papíře', /function _denikVydajeHTML\(m, y, kniha\)/.test(pj) && /class="kn-vyd"/.test(pj) && /\.kn-vyd\{display:flex/.test(kn));

// 5) Kalkulačky
t('všechny kalkulačky jako dlaždice v mřížce, Zdražení i Mzda mezi nimi', /\.kalk-grid\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(300px,1fr\)\)/.test(kk) && /zdrazeni: \{ ikona: '📈'/.test(kk) && /mzda: \{ ikona: '⏱️'/.test(kk) && /\.kalk-dl\.otevrena\{grid-column:1\/-1/.test(kk));
t('celá hlavička dlaždice je tlačítko s aria-expanded', /<button type="button" class="kalk-dl-hl" aria-expanded="\$\{otevrena\}"/.test(kk) && !/Otevřít kalkulačku →/.test(kk));
t('Co kdyby zdražilo: posuvník 1–30 % a graf kategorií', /type="range" min="1" max="30"/.test(ch) && /oninput="chytreZdrazeniPct\(this\.value, true\)"/.test(ch) && /aria-label="Graf: o kolik by ročně podražily/.test(ch));
t('Skutečná hodinová mzda: graf času a peněz', /aria-label="Graf: měsíční čas a peníze včetně dojíždění"/.test(ch) && /function chytreMzdaTeaser\(D\)/.test(ch));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
