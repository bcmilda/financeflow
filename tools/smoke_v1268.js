// FinanceFlow · smoke test · v12.68 (S29) · Milan 22. 11.: „na PC nevidím dvoustránku, každá stránka stejně vysoká“
// + zbytek konceptu knihy (kromě Osy života). Negativní kontrola: na v12.67 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const kn = R('denik-kniha.js', '../js/denik-kniha.js'), pj = R('projects.js', '../js/projects.js');

// 1) Dvoustrana: listování po dvou stránkách
try {
  const C = {};
  vm.createContext(C);
  vm.runInContext(kn.slice(kn.indexOf('const KNIHA_LISTY'), kn.indexOf('//  Vzhledy knihy')) + 'let _knihaList = 0, _knihaObsahStr = true, _knihaDvoj = true;' +
    grab(kn, 'knihaDalsiList') + grab(kn, 'knihaLevaStrana') + grab(kn, 'knihaCil') + 'this.L = KNIHA_LISTY; this.nastav = (l, o) => { _knihaList = l; _knihaObsahStr = o; }; this.cil = knihaCil; this.leva = knihaLevaStrana;', C);
  const id = x => x.zavrit ? 'zavrit' : x.mesic ? 'mesic' + x.mesic : x.obsah ? 'obsah' : C.L[x.list].id;
  C.nastav(0, true);
  t('obsah + Měsíc jsou jedna dvoustrana, dál Týden', C.leva() === 0 && id(C.cil(1)) === 'tyden' && id(C.cil(-1)) === 'zavrit');
  C.nastav(0, false); t('Měsíc je pravá stránka první dvoustrany', C.leva() === 0);
  C.nastav(2, false); t('Týden | Útraty → zpět na obsah, vpřed na Čísla', C.leva() === 2 && id(C.cil(-1)) === 'obsah' && id(C.cil(1)) === 'cisla');
  C.nastav(C.L.length - 1, false); t('za Kronikou další měsíc', id(C.cil(1)) === 'mesic1');
} catch (e) { bad++; console.log('❌ dvoustrana:', e.message); }
t('na PC dvě stránky vedle sebe se stejnou výškou', /<div class="kn-dvoj">/.test(kn) && /\.kn-dvoj\{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr;align-items:stretch\}/.test(kn) && /\.kn-dvoj \.kn-telo>\*\{flex:1/.test(kn));
t('dozadu se otáčí levá stránka', /getElementById\(_knihaDvoj && dir < 0 \? 'knihaTeloL' : 'knihaTelo'\)/.test(kn));

// 2) Zbytek konceptu
t('nový list „Útraty a zápisky“ hned za Týdnem', /\{ id: 'tyden'[^\n]*\n\s*\{ id: 'utraty', nazev: 'Útraty a zápisky'/.test(kn));
t('Zápisky k výdajům na listu Útraty, ne v Kronice', /const _vydaje=_denikVydajeHTML\(m,y(,typeof knihaRender==='function')?\);/.test(pj) && !/\$\{_denikVydajeHTML\(m,y\)\}/.test(pj) && /_knihaCasti\.vydaje/.test(kn));
t('Stálo to za to + Co se opakuje u Vyhodnocení', /const _hodnoceni=`\$\{typeof revDenikHTML/.test(pj) && /knihaListKonec\(D, m, y\)\}\$\{_knihaCasti\.hodnoceni/.test(kn));
t('Kronika po kapitolách I–IV (Osa života beze změny)', /_kap\('I','Kde jsi na cestě'\)/.test(pj) && /_kap\('II','Životní mapa'\)/.test(pj) && /_kap\('III','Osa života'\)\}\$\{_osaZivotaHTML\(\)\}/.test(pj) && /Kapitola IV<\/span>Rok v číslech/.test(kn));
t('Měsíc: kalendář místo Den po dni, klepnutí otevře týden', /class="kn-kal"/.test(kn) && /onclick="knihaDenNaTyden\(\$\{d\}\)"/.test(kn) && /function knihaDenNaTyden\(d\)/.test(kn));

console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
process.exit(bad ? 1 : 0);
