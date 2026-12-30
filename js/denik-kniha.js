// FinanceFlow · v13.30 · denik-kniha.js · 2026-12-29
// ══════════════════════════════════════════════════════════════════════
//  📖 DENÍK JAKO KNIHA (S29, Milan: „alternativa pro lidi, kterým se líbí zápisníky, papír a tužka“)
//  cesta: Analýzy → 📖 Deník
//  • listy měsíce (tažení prstem do stran, šipky dole): Měsíc · Čísla · Úkolníček · Dlužníček · Vyhodnocení · Kronika
//  • 📑 Obsah roku, 🔖 záložka na běžící měsíc, 🔍 hledání v zápiscích, 🎨 vzhled knihy
//  • psaní: předsevzetí, jedna věta ke dni, volná stránka, vyhodnocení měsíce, 🎤 diktování
//  • úkolníček: nesplněný úkol se sám přepíše do dalšího měsíce
//  • dlužníček: půjčky z karty Půjčky + vlastní dluhy (rodina, známí) se splátkami v libovolné výši
//
//  Data (users/{uid}/data/kniha, osobní – partnerovi se nesdílí):
//    S.kniha = { mesice: { 'RRRR-MM': { predsevzeti, splneno:'ano'|'napul'|'ne', povedlo, jinak, volna, dny:{ 'D': text } } },
//                ukoly:  [ { id, text, od:'RRRR-MM', hotovo:'RRRR-MM-DD'|null } ],
//                dluhy:  [ { id, kdo, smer:'dluzim'|'dluzi', castka, pozn, od:'RRRR-MM-DD', splatky:[ { d:'RRRR-MM-DD', kc, pozn } ] } ] }
//  Vzhled: S.uiCfg.kniha = { skin, pismo, ink, mic }
//  Stávající obsah Deníku (predikce × skutečnost, graf, kronika) se nemění – jen se rozdělil na listy.
// ══════════════════════════════════════════════════════════════════════

//  v12.64: kr = krátký název na barevné záložce po straně, barva = barva záložky (bílé písmo má kontrast ≥ 4,5 : 1)
const KNIHA_LISTY = [
  { id: 'mesic',  nazev: 'Měsíc',       kr: 'Měsíc',   barva: '#a8322b' },
  { id: 'tyden',  nazev: 'Týden',       kr: 'Týden',   barva: '#2f5d8a' },
  { id: 'utraty', nazev: 'Útraty a zápisky', kr: 'Útraty', barva: '#7a2f3f' },   // v12.68
  { id: 'cisla',  nazev: 'Čísla',       kr: 'Čísla',   barva: '#7a5b14' },
  { id: 'ukoly',  nazev: 'Úkolníček',   kr: 'Úkoly',   barva: '#3f6a2c' },
  { id: 'dluhy',  nazev: 'Dlužníček',   kr: 'Dluhy',   barva: '#8a4b1f' },
  { id: 'barvy',  nazev: 'Vybarvování', kr: 'Barvy',   barva: '#9a2f6b' },
  { id: 'obalky', nazev: 'Obálky',      kr: 'Obálky',  barva: '#1f6b62' },
  { id: 'konec',  nazev: 'Vyhodnocení', kr: 'Konec',   barva: '#5b4a8a' },
  { id: 'kronika', nazev: 'Kronika',    kr: 'Kronika', barva: '#2b2116' },
];

//  Vzhledy knihy. „starobyla“ = původní vzhled Deníku (výchozí).
const KNIHA_SKINY = {
  starobyla: { nazev: 'Starobylá kniha', tmavy: false, obal: 'linear-gradient(140deg,#4a3423 0%,#2e1f13 55%,#241810 100%)',
    bg: 'linear-gradient(108deg,#e8dcbc 0%,#f3ead2 30%,#f6efdb 55%,#eee2c3 100%)', vzor: 'none', vel: 'auto',
    text: '#3d2f22', tlum: '#6b5741', linka: 'rgba(90,60,30,.4)', tisk: "Georgia,'Times New Roman',serif", pole: 'rgba(255,255,255,.35)' },
  sesit: { nazev: 'Školní sešit', tmavy: false, obal: '#1d3557', bg: '#f7f5ee',
    vzor: 'linear-gradient(90deg,transparent 30px,#e3a9a3 30px,#e3a9a3 31px,transparent 31px)', vel: 'auto',
    text: '#23262f', tlum: '#5c606c', linka: '#c9cbd6', tisk: "'Instrument Sans',system-ui,sans-serif", pole: '#ffffff' },
  ctverecek: { nazev: 'Čtverečkovaný', tmavy: false, obal: '#3a3f4b', bg: '#f6f6f1',
    vzor: 'linear-gradient(#d9dbe0 1px,transparent 1px),linear-gradient(90deg,#d9dbe0 1px,transparent 1px)', vel: '18px 18px',
    text: '#23262f', tlum: '#5c606c', linka: '#b9bcc6', tisk: "'Instrument Sans',system-ui,sans-serif", pole: '#ffffff' },
  tecky: { nazev: 'Tečkovaný zápisník', tmavy: false, obal: '#1f6b5a', bg: '#faf8f2',
    vzor: 'radial-gradient(#b9b4a3 1px,transparent 1.3px)', vel: '16px 16px',
    text: '#23262f', tlum: '#5c606c', linka: '#cfc9b6', tisk: "'Instrument Sans',system-ui,sans-serif", pole: '#ffffff' },
  kraft: { nazev: 'Balicí papír', tmavy: false, obal: '#3b2a1a', bg: '#d9c19a', vzor: 'none', vel: 'auto',
    text: '#2a1f14', tlum: '#4f3d2a', linka: 'rgba(60,40,20,.45)', tisk: "Georgia,'Times New Roman',serif", pole: 'rgba(255,255,255,.4)' },
  nocni: { nazev: 'Noční (tmavý papír)', tmavy: true, obal: '#0b0d14', bg: '#1b1f2b', vzor: 'none', vel: 'auto',
    text: '#e8eaf2', tlum: '#a8aec8', linka: '#3a4158', tisk: "'Instrument Sans',system-ui,sans-serif", pole: '#252a38' },
};
//  Písma zápisků (to, co píšeš ty). g = rodina na Google Fonts (všechna mají českou diakritiku).
const KNIHA_PISMA = {
  caveat:  { nazev: 'Rukopis (Caveat)',     css: "'Caveat',cursive",         g: 'Caveat:wght@500;700', vel: 1.42 },
  kalam:   { nazev: 'Propiska (Kalam)',     css: "'Kalam',cursive",          g: 'Kalam:wght@400;700',  vel: 1.12 },
  patrick: { nazev: 'Tiskací ručně (Patrick Hand)', css: "'Patrick Hand',cursive", g: 'Patrick+Hand', vel: 1.22 },
  dancing: { nazev: 'Krasopis (Dancing Script)', css: "'Dancing Script',cursive", g: 'Dancing+Script:wght@500;700', vel: 1.34 },
  georgia: { nazev: 'Knižní (Georgia)',     css: "Georgia,'Times New Roman',serif", g: '', vel: 1.02 },
  bezne:   { nazev: 'Běžné (jako aplikace)',   css: "'Instrument Sans',system-ui,sans-serif", g: '', vel: 1 },
};
//  Barva písma zápisků: [na světlém papíře, na tmavém papíře]
const KNIHA_INK = {
  modra:   { nazev: 'Modrá propiska', b: ['#1f3a8a', '#a9c0ff'] },
  cerna:   { nazev: 'Černá',          b: ['#1d1f26', '#eef0f6'] },
  tuzka:   { nazev: 'Tužka',          b: ['#4b4f58', '#c6cad3'] },
  sepie:   { nazev: 'Sépie',          b: ['#5b3a1e', '#e3c9a2'] },
  zelena:  { nazev: 'Zelená',         b: ['#15502b', '#8fdca8'] },
  fialova: { nazev: 'Fialová',        b: ['#55308a', '#cdb6f3'] },
  cervena: { nazev: 'Červená',        b: ['#96211d', '#f4a7a1'] },
};

const KNIHA_MES_2P = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
let _knihaDnyVse = false;   // Den po dni: rozbalené starší dny
let _knihaList = 0;          // index listu v KNIHA_LISTY
let _knihaCasti = null;      // HTML stávajícího Deníku rozdělené na listy (z renderDenik)

// ── čisté funkce (testy) ─────────────────────────────────────────────
function knihaYm(y, m) { return `${y}-${String(m + 1).padStart(2, '0')}`; }
function knihaIso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function knihaMesicuMezi(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
function knihaCfgZ(ui) {
  const c = (ui && ui.kniha) || {};
  return { skin: KNIHA_SKINY[c.skin] ? c.skin : 'starobyla', pismo: KNIHA_PISMA[c.pismo] ? c.pismo : 'caveat', ink: KNIHA_INK[c.ink] ? c.ink : 'modra', mic: c.mic !== false,
    zamek: c.zamek === 'app' ? 'app' : (c.zamek === 'vlastni' && c.zamekHash ? 'vlastni' : 'ne'), zamekHash: c.zamekHash || '' };
}
function knihaDataZ(K) {
  K = (K && typeof K === 'object') ? K : {};
  if (!K.mesice || typeof K.mesice !== 'object') K.mesice = {};
  if (!Array.isArray(K.ukoly)) K.ukoly = K.ukoly && typeof K.ukoly === 'object' ? Object.values(K.ukoly) : [];
  if (!Array.isArray(K.dluhy)) K.dluhy = K.dluhy && typeof K.dluhy === 'object' ? Object.values(K.dluhy) : [];
  K.dluhy.forEach(d => { if (d && !Array.isArray(d.splatky)) d.splatky = d.splatky && typeof d.splatky === 'object' ? Object.values(d.splatky) : []; });
  return K;
}
//  Úkoly na stránce měsíce `ym`. Úkol patří do každého měsíce od založení do splnění:
//   • splněný v tomto měsíci → 'hotovo'
//   • nesplněný (nebo splněný až později) v MINULÉM měsíci → 'preneseno' (přepsal se dál)
//   • nesplněný v běžícím / budoucím měsíci → 'otevreny'; kolikrat = o kolik měsíců se už přepsal
function knihaUkolyMesice(ukoly, ym, dnesYm) {
  const out = [];
  (ukoly || []).forEach(u => {
    if (!u || !u.text || !u.od || u.od > ym) return;
    const hm = u.hotovo ? String(u.hotovo).slice(0, 7) : null;
    if (hm && hm < ym) return;                                   // splněno dřív → na této stránce už není
    const kolikrat = knihaMesicuMezi(u.od, ym);
    if (hm === ym) out.push({ u, stav: 'hotovo', kolikrat });
    else if (ym < dnesYm) out.push({ u, stav: 'preneseno', kolikrat });
    else out.push({ u, stav: 'otevreny', kolikrat });
  });
  const por = { otevreny: 0, preneseno: 1, hotovo: 2 };
  return out.sort((a, b) => por[a.stav] - por[b.stav] || b.kolikrat - a.kolikrat);
}
function knihaKolikrat(n) { return n <= 0 ? '' : n === 1 ? '' : n === 2 ? ' · podruhé' : n === 3 ? ' · potřetí' : ` · už ${n}×`; }
function knihaDluhSplaceno(d) { return ((d && d.splatky) || []).reduce((a, s) => a + (Number(s && s.kc) || 0), 0); }
function knihaDluhZbyva(d) { return Math.max(0, Math.round(((Number(d && d.castka) || 0) - knihaDluhSplaceno(d)) * 100) / 100); }
//  Hledání v zápiscích celé knihy → [{ ym, kde, text }]
function knihaHledej(K, q) {
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const n = norm(q).trim(); if (n.length < 2) return [];
  const out = [], ma = t => t && norm(t).includes(n);
  Object.keys((K && K.mesice) || {}).sort().reverse().forEach(ym => {
    const M = K.mesice[ym] || {};
    if (ma(M.predsevzeti)) out.push({ ym, kde: 'Předsevzetí', text: M.predsevzeti, list: 'mesic' });
    Object.keys(M.dny || {}).sort((a, b) => a - b).forEach(d => { if (ma(M.dny[d])) out.push({ ym, kde: `${+d}. den`, text: M.dny[d], list: 'mesic' }); });
    if (ma(M.volna)) out.push({ ym, kde: 'Volná stránka', text: M.volna, list: 'ukoly' });
    if (ma(M.povedlo)) out.push({ ym, kde: 'Co se povedlo', text: M.povedlo, list: 'konec' });
    if (ma(M.jinak)) out.push({ ym, kde: 'Co příště jinak', text: M.jinak, list: 'konec' });
  });
  ((K && K.ukoly) || []).forEach(u => { if (u && ma(u.text)) out.push({ ym: u.hotovo ? String(u.hotovo).slice(0, 7) : null, kde: u.hotovo ? 'Úkol (hotový)' : 'Úkol', text: u.text, list: 'ukoly' }); });
  ((K && K.dluhy) || []).forEach(d => { if (d && (ma(d.kdo) || ma(d.pozn))) out.push({ ym: null, kde: 'Dlužníček', text: `${d.kdo || ''}${d.pozn ? ' – ' + d.pozn : ''}`, list: 'dluhy' }); });
  return out.slice(0, 60);
}
//  Posun o list: za posledním listem začíná další měsíc, před prvním končí předchozí.
function knihaDalsiList(list, dir, n) {
  const x = list + dir;
  if (x < 0) return { list: n - 1, mesic: -1 };
  if (x >= n) return { list: 0, mesic: 1 };
  return { list: x, mesic: 0 };
}
//  Obsah roku: 12 řádků. saldo = příjmy − výdaje dokončeného měsíce.
function knihaObsahRoku(D, y, now, K) {
  const dnes = now || new Date(), cm = dnes.getMonth(), cy = dnes.getFullYear();
  return Array.from({ length: 12 }, (_, m) => {
    const txs = (typeof getTx === 'function' ? getTx(m, y, D) : []) || [];
    const ziv = txs.some(t => t && !t.splitParent && (t.type === 'income' || t.type === 'expense'));
    const M = ((K && K.mesice) || {})[knihaYm(y, m)];
    const zapsano = !!(M && (M.predsevzeti || M.volna || M.povedlo || M.jinak || Object.keys(M.dny || {}).length));
    const budouci = y > cy || (y === cy && m > cm), probiha = y === cy && m === cm;
    const saldo = ziv ? Math.round(incSum(txs, D) - expSum(txs, D)) : 0;
    return { m, stav: probiha ? 'probiha' : budouci ? 'budouci' : (ziv || zapsano ? 'hotovo' : 'prazdny'), saldo, ziv, zapsano };
  });
}

// ── stav a ukládání ──────────────────────────────────────────────────
function knihaCfg() { return knihaCfgZ(typeof S !== 'undefined' ? S.uiCfg : null); }
function knihaData() { S.kniha = knihaDataZ(S.kniha); return S.kniha; }
function knihaJenCteni() { return (typeof viewingUid !== 'undefined' && !!viewingUid); }
function knihaMesic(ym, zaloz) {
  const K = knihaData();
  if (!K.mesice[ym]) { if (!zaloz) return {}; K.mesice[ym] = {}; }
  return K.mesice[ym];
}
function knihaUloz(bezKresleni) {
  if (knihaJenCteni()) return;
  if (typeof save === 'function') save();
  if (!bezKresleni && typeof renderDenik === 'function') renderDenik();
}
function knihaNastav(klic, hodnota) {
  if (!S.uiCfg) S.uiCfg = {};
  S.uiCfg.kniha = Object.assign({}, S.uiCfg.kniha || {}, { [klic]: hodnota });
  if (typeof save === 'function') save();
  if (typeof renderDenik === 'function') renderDenik();
  const o = document.getElementById('knihaOkno'); if (o && o.dataset.druh === 'vzhled') knihaVzhled();
}
function knihaNactiPismo(id) {
  const p = KNIHA_PISMA[id]; if (!p || !p.g || typeof document === 'undefined') return;
  const lid = 'knihaFont_' + id; if (document.getElementById(lid)) return;
  const l = document.createElement('link'); l.id = lid; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=' + p.g + '&display=swap';
  document.head.appendChild(l);
}

// ── styl ─────────────────────────────────────────────────────────────
function knihaStyl() {
  if (typeof document === 'undefined' || document.getElementById('knihaStyl')) return;
  const s = document.createElement('style'); s.id = 'knihaStyl';
  s.textContent = `
.kn-lista{display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
.kn-lista .kn-mes{font-size:.86rem;font-weight:700;margin-right:auto}
.kn-tl{font:inherit;font-size:.76rem;font-weight:600;min-height:40px;padding:0 11px;border-radius:10px;border:1px solid var(--border2);background:var(--surface2);color:var(--text);cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.kn-zalozky{display:flex;gap:5px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}
.kn-zalozky::-webkit-scrollbar{display:none}
.kn-zal{font:inherit;font-size:.76rem;font-weight:600;min-height:38px;padding:0 12px;border-radius:9px 9px 0 0;border:1px solid var(--border2);border-bottom:none;background:var(--surface2);color:#a8aec8;cursor:pointer;white-space:nowrap;flex:none}
.kn-zal[aria-current="page"]{background:var(--kp-akt,#f3ead2);color:var(--kp-akt-t,#3d2f22);font-weight:800;border-color:transparent}
.kn-telo{transform-origin:left center;touch-action:pan-y pinch-zoom;position:relative;z-index:2;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.kn-telo.zoom{touch-action:pan-x pan-y pinch-zoom}
.kn-kniha{display:flex;align-items:flex-start;position:relative}
.kn-strana{flex:1;min-width:0;position:relative}
.kn-kal{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
.kn-kal .h{font-size:.68rem;text-align:center;color:var(--kp-tlum);text-transform:uppercase;letter-spacing:.04em}
.kn-kal button{position:relative;min-height:46px;border:1px solid var(--kp-linka);border-radius:6px;background:var(--kp-pole);color:var(--kp-text);font-family:inherit;cursor:pointer;padding:3px 2px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:1px}
.kn-kal button b{font-size:.86rem}
.kn-kal button i{font-style:normal;font-size:.62rem;color:var(--kp-tlum);white-space:nowrap}
.kn-kal button u{position:absolute;right:3px;top:1px;text-decoration:none;font-size:.62rem}
.kn-kal button.dnes{border:2px solid #a3231c}
.kn-kal button.pak{opacity:.55}
.kn-kap{margin:14px 2px 6px;font-family:var(--kp-tisk,Georgia,serif);font-size:1.05rem;font-weight:700;color:var(--text)}
.kn-kap span{display:block;font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;opacity:.7;font-weight:600}
.kn-skup>*+*{margin-top:8px}
.kn-vyd{display:flex;align-items:center;gap:10px;width:100%;padding:9px 2px;border:0;border-bottom:1px solid var(--kp-linka);background:none;color:var(--kp-text);font-family:var(--kp-tisk,Georgia,serif);text-align:left;cursor:pointer}
.kn-vyd .n{flex:1;min-width:0;display:flex;flex-direction:column}
.kn-vyd .n b{font-weight:600;font-size:.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kn-vyd .n i{font-style:normal;font-size:.7rem;color:var(--kp-tlum)}
.kn-vyd .z{font-family:var(--kp-font);color:var(--kp-ink);font-size:.9rem;white-space:nowrap}
.kn-vyd .c{font-weight:700;color:#a3231c;white-space:nowrap}
.kn-dvoj .kn-skup>:last-child{flex:1}
.kn-dvoj{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr;align-items:stretch}
.kn-dvoj>.kn-strana{display:flex;flex-direction:column}
.kn-dvoj .kn-telo{flex:1;display:flex;flex-direction:column}
.kn-dvoj .kn-telo>*{flex:1;max-width:none!important;box-sizing:border-box;display:flex;flex-direction:column}
.kn-dvoj .kn-telo>*>.kn-papir:last-child{flex:1}
.kn-dvoj .kn-strana.lev .kn-obal,.kn-dvoj .kn-strana.lev .denik-book{border-radius:14px 4px 4px 14px}
.kn-dvoj .kn-strana.prava .kn-obal,.kn-dvoj .kn-strana.prava .denik-book{border-radius:4px 14px 14px 4px}
.kn-dvoj .kn-strana.lev .kn-papir{box-shadow:inset -16px 0 14px -12px rgba(50,30,10,.38)}
.kn-dvoj .kn-telo#knihaTeloL{transform-origin:right center}
.kn-strana .kn-obal{border-radius:6px 14px 14px 6px}
.kn-strana .kn-papir{box-shadow:inset 16px 0 14px -12px rgba(50,30,10,.38),3px 0 0 -1px rgba(0,0,0,.06)}
.kn-pod{position:absolute;left:0;right:0;top:0;z-index:1;overflow:hidden;pointer-events:none}
.kn-pod .kn-papir{min-height:340px}
.kn-zalozky{position:sticky;top:8px;display:flex;flex-direction:column;gap:4px;padding:14px 0 8px;margin-left:-3px;flex:none;align-self:flex-start;z-index:3}
.kn-zal{font:inherit;font-size:.72rem;font-weight:600;writing-mode:vertical-rl;width:30px;min-height:58px;padding:6px 0;border:none;border-radius:0 8px 8px 0;background:var(--zb);color:#fff;cursor:pointer;box-shadow:2px 2px 4px rgba(0,0,0,.35);opacity:.86;letter-spacing:.02em}
.kn-zal[aria-current="page"]{width:38px;opacity:1;font-weight:800;box-shadow:3px 3px 6px rgba(0,0,0,.45)}
.kn-zal.obsah{background:#d9c08a;color:#2b2116}
.kn-zavrena{display:flex;flex-direction:column;align-items:center;gap:18px;padding:18px 0 26px}
.kn-desky{position:relative;width:min(84vw,max(300px,32vw),460px);aspect-ratio:3/4;border-radius:6px 16px 16px 6px;background:var(--kp-obal);box-shadow:0 20px 44px rgba(0,0,0,.55),inset 14px 0 12px -6px rgba(0,0,0,.45),inset -4px 0 8px rgba(0,0,0,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;border:none;font-family:Georgia,'Times New Roman',serif;color:#d9bd78;transform-origin:left center;padding:0}
.kn-desky::before{content:'';position:absolute;left:26px;right:14px;top:14px;bottom:14px;border:1.5px dashed rgba(217,189,120,.55);border-radius:9px;pointer-events:none}
.kn-desky.mala{width:min(58vw,max(220px,24vw),340px)}
.kn-desky.mala .t{font-size:2.6rem}
.kn-desky .t{font-size:clamp(3.4rem,4.6vw,5rem);font-weight:700;line-height:1;text-shadow:0 1px 0 rgba(0,0,0,.6)}
.kn-desky .r{font-size:1.4rem}
.kn-desky .z{position:absolute;right:-12px;top:44%;width:44px;height:58px;border-radius:9px;background:linear-gradient(180deg,#6a4126,#3a2212);box-shadow:0 4px 10px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center}
.kn-pin{display:flex;flex-direction:column;align-items:center;gap:10px}
.kn-pin .tecky{display:flex;gap:12px;min-height:16px}
.kn-pin .tecky span{width:14px;height:14px;border-radius:7px;border:2px solid #d9bd78;box-sizing:border-box}
.kn-pin .tecky span.p{background:#d9bd78}
.kn-klav{display:grid;grid-template-columns:repeat(3,64px);gap:10px}
.kn-klav button{height:52px;border-radius:26px;border:1px solid rgba(217,189,120,.4);background:var(--surface2);color:var(--text);font:inherit;font-size:1.25rem;cursor:pointer}
.kn-ob-radek{display:flex;align-items:center;gap:6px;width:100%;min-height:42px;background:none;border:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left;font-size:1rem}
.kn-ob-radek .tc{flex:1;border-bottom:1.5px dotted var(--kp-linka);transform:translateY(5px);min-width:20px}
.kn-mesice{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:6px}
.kn-mesice button{min-height:44px;border-radius:8px;border:1px solid var(--kp-linka);background:var(--kp-pole);color:var(--kp-text);font:inherit;font-size:.8rem;cursor:pointer;padding:2px}
.kn-mesice button.ted{border:2px solid #a3231c;font-weight:700}
.kn-obal{background:var(--kp-obal);border-radius:14px;padding:10px;box-shadow:0 10px 26px rgba(0,0,0,.45)}
.kn-papir{position:relative;background:var(--kp-bg);background-size:var(--kp-vel);color:var(--kp-text);font-family:var(--kp-tisk);border-radius:8px;padding:18px 16px 16px;margin-bottom:8px;overflow-wrap:anywhere}
.kn-papir:last-child{margin-bottom:0}
.kniha[data-skin="sesit"] .kn-papir{padding-left:42px}
.kn-papir::before{content:'';position:absolute;inset:0;border-radius:8px;background-image:var(--kp-vzor);background-size:var(--kp-vel);pointer-events:none}
.kn-papir>*{position:relative}
.kn-h{font-family:var(--kp-font);font-size:calc(1.5rem*var(--kp-fs));font-weight:700;line-height:1.05;color:var(--kp-text);margin:0 0 4px}
.kn-stitek{font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--kp-tlum);display:block;margin:12px 0 4px}
.kn-pozn{font-size:.74rem;color:var(--kp-tlum);line-height:1.5}
.kn-ruka{font-family:var(--kp-font);font-size:calc(.95rem*var(--kp-fs));line-height:1.25;color:var(--kp-ink)}
.kn-pole{width:100%;box-sizing:border-box;font-family:var(--kp-font);font-size:calc(.95rem*var(--kp-fs));line-height:1.25;color:var(--kp-ink);background:transparent;border:none;border-bottom:1px solid var(--kp-linka);border-radius:0;padding:5px 2px;min-height:40px;outline-offset:2px}
.kn-pole::placeholder{color:var(--kp-tlum);opacity:.75;font-family:var(--kp-tisk);font-size:.8rem}
textarea.kn-pole{resize:vertical;border:1px solid var(--kp-linka);border-radius:6px;padding:8px;background:var(--kp-pole);min-height:86px}
.kn-ram{border:1.5px solid var(--kp-ink);border-radius:8px;background:var(--kp-pole);padding:0 10px;min-height:46px}
.kn-radek{display:flex;gap:8px;align-items:center}
.kn-mic{width:44px;height:44px;flex:none;border-radius:50%;border:1.5px solid var(--kp-ink);background:transparent;color:var(--kp-ink);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.kn-mic.posloucha{background:#b3261e;border-color:#b3261e;color:#fff}
.kn-btn{font:inherit;font-family:var(--kp-tisk);font-size:.8rem;font-weight:700;min-height:44px;padding:0 14px;border-radius:8px;border:1.5px solid var(--kp-text);background:transparent;color:var(--kp-text);cursor:pointer}
.kn-btn.plny{background:var(--kp-text);color:var(--kp-papir-t)}
.kn-btn.maly{min-height:36px;padding:0 10px;font-size:.74rem}
.kn-den{display:grid;grid-template-columns:52px 1fr auto;gap:6px;align-items:center;border-bottom:1px solid var(--kp-linka)}
.kn-den .d{font-size:.74rem;font-weight:700;color:var(--kp-text)}
.kn-den .kc{font-size:.72rem;white-space:nowrap;font-variant-numeric:tabular-nums}
.kn-den .kn-pole{border-bottom:none}
.kn-den.dnes{border:1.5px solid var(--kp-ink);border-radius:8px;padding:0 8px;background:var(--kp-pole);margin:6px 0}
.kn-ukol{display:grid;grid-template-columns:40px 1fr auto;gap:4px;align-items:center;min-height:50px;border-bottom:1px solid var(--kp-linka)}
.kn-ukol input[type=checkbox]{width:24px;height:24px;margin:0 8px;accent-color:var(--kp-ink)}
.kn-ukol .hot{text-decoration:line-through;opacity:.7}
.kn-x{width:48px;height:48px;border:none;background:transparent;color:var(--kp-tlum);font-size:1.3rem;cursor:pointer;touch-action:manipulation}
.kn-papir>.kn-x{position:absolute!important;z-index:5}
.kn-dluh{border:1px solid var(--kp-linka);border-radius:8px;padding:10px 12px;margin-top:8px;background:var(--kp-pole)}
.kn-prouzek{height:8px;border-radius:4px;background:var(--kp-linka);overflow:hidden;margin:6px 0}
.kn-prouzek>span{display:block;height:100%;background:var(--kp-ink)}
.kn-volba{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.kn-volba label{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;border:1.5px solid var(--kp-text);border-radius:8px;font-size:.8rem;font-weight:600;cursor:pointer}
.kn-volba label.vyb{background:var(--kp-zvyr);font-weight:800}
.kn-nav{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin:10px 0 14px}
.kn-nav .kn-tl:last-child{justify-self:end}
.kn-nav .st{font-size:.72rem;color:#a8aec8;text-align:center}
.kniha:not([data-skin="starobyla"]) .denik-book{background:var(--kp-obal)}
.kniha[data-papir="1"] .denik-page,.kniha[data-papir="1"] .denik-sheet{background:var(--kp-bg);color:var(--kp-text);font-family:var(--kp-tisk);box-shadow:none;border-radius:8px}
.kniha[data-papir="1"] .denik-page::after{display:none}
.kniha[data-papir="1"] .denik-h{color:var(--kp-text);border-color:var(--kp-linka);font-family:var(--kp-tisk)}
.kniha[data-papir="1"] .denik-row{border-color:var(--kp-linka)}
.kniha[data-papir="1"] .denik-row .dl{color:var(--kp-tlum)}
.kniha[data-papir="1"] .denik-row .dv{color:var(--kp-text)}
.kn-kal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center;font-size:.8rem;font-weight:600}
.kn-kal .b{height:40px;border-radius:6px;border:1.5px solid var(--kp-text);display:flex;align-items:center;justify-content:center;background:var(--kp-pole)}
.kn-kal .b.bez{background:var(--kp-ink);border-color:var(--kp-ink);color:var(--kp-papir-t)}
.kn-kal .b.dnes{outline:2.5px solid #b3261e;outline-offset:1px}
.kn-kal .b.pak{border-style:dashed;color:var(--kp-tlum);background:transparent}
.kn-dil{height:34px;border:1.5px solid var(--kp-text);background:var(--kp-pole);cursor:pointer;padding:0}
.kn-dil.pl{background:var(--kp-ink)}
.kn-tyd{height:30px;border:1.5px solid var(--kp-text);border-radius:5px;background:var(--kp-pole);color:var(--kp-text);font:inherit;font-size:.68rem;font-weight:700;cursor:pointer;padding:0}
.kn-tyd.pl{background:var(--kp-ink);border-color:var(--kp-ink);color:var(--kp-papir-t)}
.raz-svg{display:block;max-width:100%;height:auto;overflow:visible;opacity:.88}
.raz-mriz{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:20px 12px;margin-top:14px}
.raz-mriz>div{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;text-align:center;font-size:.8rem;line-height:1.35}
.raz-mriz span{overflow-wrap:anywhere}
.kn-obalka{position:relative;border:1.5px solid var(--kp-text);border-radius:6px;padding:30px 10px 10px;background:var(--kp-pole);overflow:hidden}
.kn-obalka.pres{border-color:#a3231c;border-width:2px}
.kn-obalka svg{position:absolute;left:0;top:0}
.kn-uct{font:inherit;text-align:left;position:relative;background:#fff;color:#23262f;border:1px solid #b9b4a3;border-radius:2px;padding:16px 10px 10px;cursor:pointer;box-shadow:0 2px 5px rgba(0,0,0,.2)}
.kn-uct::before{content:'';position:absolute;left:50%;top:-8px;width:50px;height:16px;margin-left:-25px;background:rgba(251,233,168,.92);border:1px solid #d9c676}
#knihaTisk{display:none}
@media print{body>*:not(#knihaTisk){display:none!important}#knihaTisk{display:block!important;color:#000;background:#fff;font-family:Georgia,serif;font-size:10.5pt;line-height:1.45}
#knihaTisk h1{font-size:20pt;margin:0 0 2mm}#knihaTisk h2{font-size:12pt;margin:5mm 0 1.5mm;border-bottom:.3mm solid #000}
#knihaTisk .r{display:flex;justify-content:space-between;gap:4mm;border-bottom:.2mm solid #999;min-height:7.5mm;align-items:flex-end}
#knihaTisk .str{page-break-after:always}#knihaTisk .str:last-child{page-break-after:auto}
@page{size:A5;margin:12mm}}
#knihaOkno{position:fixed;inset:0;z-index:10060;background:rgba(8,10,20,.86);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:14px 10px calc(14px + env(safe-area-inset-bottom))}
#knihaOkno .kn-obal{width:100%;max-width:460px}
.kn-vz{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.kn-vz button{font:inherit;font-size:.78rem;font-weight:600;min-height:64px;border-radius:8px;border:2px solid transparent;cursor:pointer;padding:6px;text-align:center}
.kn-vz button[aria-pressed="true"]{border-color:#4ade80;box-shadow:0 0 0 2px rgba(74,222,128,.35)}
.kn-ob{font:inherit;display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;min-height:50px;width:100%;text-align:left;border:none;border-bottom:1px solid var(--kp-linka);background:transparent;color:var(--kp-text);cursor:pointer;padding:0 4px}
.kn-ob.ted{background:var(--kp-zvyr)}
@media (prefers-reduced-motion:reduce){.kn-telo{animation:none!important}}
`;
  document.head.appendChild(s);
}
function knihaPromenne(cfg) {
  const sk = KNIHA_SKINY[cfg.skin], p = KNIHA_PISMA[cfg.pismo], ink = KNIHA_INK[cfg.ink].b[sk.tmavy ? 1 : 0];
  return `--kp-obal:${sk.obal};--kp-bg:${sk.bg};--kp-vzor:${sk.vzor};--kp-vel:${sk.vel};--kp-text:${sk.text};--kp-tlum:${sk.tlum};--kp-linka:${sk.linka};--kp-tisk:${sk.tisk};--kp-pole:${sk.pole};`
    + `--kp-ink:${ink};--kp-font:${p.css};--kp-fs:${p.vel};--kp-papir-t:${sk.tmavy ? '#1b1f2b' : '#f7f5ee'};--kp-zvyr:${sk.tmavy ? 'rgba(251,191,36,.22)' : 'rgba(251,214,96,.55)'};`
    + `--kp-akt:${sk.tmavy ? '#1b1f2b' : (cfg.skin === 'starobyla' ? '#f3ead2' : cfg.skin === 'kraft' ? '#d9c19a' : '#f7f5ee')};--kp-akt-t:${sk.text}`;
}

// ── drobnosti pro kreslení ───────────────────────────────────────────
const _knE = t => (typeof escHtml === 'function' ? escHtml(String(t == null ? '' : t)) : String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
const _knKc = v => (typeof fmtB === 'function' ? fmtB(Math.round(v)) : Math.round(v) + ' Kč');
const _knMes = ym => `${CZ_M[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
const KN_IKO = {
  mic: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  vlevo: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  vpravo: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
};
function knihaMicUmi() { return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
function knihaMicBtn(poleId, popis) {
  if (knihaJenCteni() || !knihaCfg().mic || !knihaMicUmi()) return '';
  return `<button type="button" class="kn-mic" aria-label="Nadiktovat hlasem: ${_knE(popis)}" onclick="knihaMic('${poleId}',this)">${KN_IKO.mic}</button>`;
}
//  🎤 diktování: rozpoznaný text se připíše na konec pole a pole se uloží (vyvolá se jeho onchange)
let _knihaRec = null;
function knihaMic(poleId, btn) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  const pole = document.getElementById(poleId); if (!R || !pole) return;
  if (_knihaRec) { try { _knihaRec.stop(); } catch (e) {} _knihaRec = null; return; }
  const r = new R(); _knihaRec = r; r.lang = 'cs-CZ'; r.interimResults = false; r.maxAlternatives = 1;
  if (btn) btn.classList.add('posloucha');
  r.onresult = ev => {
    const t = Array.from(ev.results).map(x => x[0].transcript).join(' ').trim(); if (!t) return;
    pole.value = (pole.value ? pole.value.replace(/\s+$/, '') + ' ' : '') + t.charAt(0).toUpperCase() + t.slice(1);
    pole.dispatchEvent(new Event('change', { bubbles: true }));
  };
  r.onerror = ev => { if (typeof showToast === 'function') showToast(ev.error === 'not-allowed' ? '🎤 Povol aplikaci mikrofon v nastavení prohlížeče' : ev.error === 'network' ? '🎤 Diktování potřebuje internet' : '🎤 Nerozuměl jsem, zkus to znovu'); };
  r.onend = () => { _knihaRec = null; if (btn) btn.classList.remove('posloucha'); };
  try { r.start(); } catch (e) { _knihaRec = null; if (btn) btn.classList.remove('posloucha'); }
}

// ── zápisy ───────────────────────────────────────────────────────────
function knihaZapis(ym, klic, hodnota) {
  if (knihaJenCteni()) return;
  const M = knihaMesic(ym, true), v = String(hodnota == null ? '' : hodnota).trim().slice(0, klic === 'volna' ? 4000 : 400);
  if (v) M[klic] = v; else delete M[klic];
  knihaUloz(true);
}
function knihaZapisDen(ym, den, hodnota) {
  if (knihaJenCteni()) return;
  const M = knihaMesic(ym, true), v = String(hodnota || '').trim().slice(0, 240);
  if (!M.dny) M.dny = {};
  if (v) M.dny[String(den)] = v; else delete M.dny[String(den)];
  knihaUloz(true);
}
function knihaSplneno(ym, v) { const M = knihaMesic(ym, true); if (M.splneno === v) delete M.splneno; else M.splneno = v; knihaUloz(); }
function knihaUkolPridej(ym) {
  const el = document.getElementById('knUkolNovy'); const t = el ? el.value.trim().slice(0, 200) : '';
  if (!t || knihaJenCteni()) return;
  const dnesYm = knihaIso(new Date()).slice(0, 7);
  const te = document.getElementById('knUkolTermin'), termin = te && /^\d{4}-\d{2}-\d{2}$/.test(te.value) ? te.value : null;
  knihaData().ukoly.push({ id: (typeof uid === 'function' ? uid() : 'u' + Date.now()), text: t, od: ym < dnesYm ? dnesYm : ym, hotovo: null, ...(termin ? { termin } : {}) });
  knihaUloz();
}
function knihaUkolPrepni(id, ym) {
  const u = knihaData().ukoly.find(x => x && x.id === id); if (!u || knihaJenCteni()) return;
  if (u.hotovo) u.hotovo = null;
  else { const dnes = knihaIso(new Date()); u.hotovo = dnes.slice(0, 7) === ym ? dnes : ym + '-28'; if (u.hotovo < u.od + '-01') u.hotovo = u.od + '-01'; }
  knihaUloz();
}
function knihaUkolSmaz(id) {
  const K = knihaData(), u = K.ukoly.find(x => x && x.id === id); if (!u || knihaJenCteni()) return;
  if (typeof confirm === 'function' && !confirm(`Smazat úkol „${u.text}“ ze všech měsíců?`)) return;
  K.ukoly = K.ukoly.filter(x => x !== u); knihaUloz();
}
function knihaDluhPridej() {
  const g = id => ((document.getElementById(id) || {}).value || '').trim();
  const kdo = g('knDluhKdo').slice(0, 60), kc = parseFloat(g('knDluhKc').replace(/\s/g, '').replace(',', '.'));
  if (knihaJenCteni()) return;
  if (!kdo || !(kc > 0)) { if (typeof showToast === 'function') showToast('Napiš, kdo a kolik'); return; }
  knihaData().dluhy.push({ id: (typeof uid === 'function' ? uid() : 'd' + Date.now()), kdo, smer: g('knDluhSmer') === 'dluzi' ? 'dluzi' : 'dluzim',
    castka: Math.round(kc * 100) / 100, pozn: g('knDluhPozn').slice(0, 160), od: knihaIso(new Date()), splatky: [] });
  knihaUloz();
}
function knihaSplatka(id) {
  const d = knihaData().dluhy.find(x => x && x.id === id); if (!d || knihaJenCteni()) return;
  const el = document.getElementById('knSpl_' + id), dt = document.getElementById('knSplD_' + id);
  const kc = parseFloat(String(el ? el.value : '').replace(/\s/g, '').replace(',', '.'));
  if (!(kc > 0)) { if (typeof showToast === 'function') showToast('Napiš částku splátky'); return; }
  const zb = knihaDluhZbyva(d);
  d.splatky.push({ d: (dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.value)) ? dt.value : knihaIso(new Date()), kc: Math.round(Math.min(kc, zb) * 100) / 100 });
  if (kc > zb && typeof showToast === 'function') showToast(`Zapsáno ${_knKc(zb)} – víc už nezbývalo`);
  knihaUloz();
}
function knihaSplatkaSmaz(id, i) {
  const d = knihaData().dluhy.find(x => x && x.id === id); if (!d || knihaJenCteni() || !d.splatky[i]) return;
  d.splatky.splice(i, 1); knihaUloz();
}
function knihaDluhSmaz(id) {
  const K = knihaData(), d = K.dluhy.find(x => x && x.id === id); if (!d || knihaJenCteni()) return;
  if (typeof confirm === 'function' && !confirm(`Smazat záznam „${d.kdo}“ i s historií splátek?`)) return;
  K.dluhy = K.dluhy.filter(x => x !== d); knihaUloz();
}

// ── listy ────────────────────────────────────────────────────────────
function knihaListMesic(D, m, y) {
  const ym = knihaYm(y, m), M = knihaMesic(ym), ro = knihaJenCteni();
  const dnes = new Date(), jeTed = dnes.getFullYear() === y && dnes.getMonth() === m;
  const budouci = y > dnes.getFullYear() || (y === dnes.getFullYear() && m > dnes.getMonth());
  const dni = new Date(y, m + 1, 0).getDate(), doDne = jeTed ? dnes.getDate() : (budouci ? 0 : dni);
  const utr = Array(dni + 1).fill(0), maTx = Array(dni + 1).fill(false);
  (getTx(m, y, D) || []).forEach(t => {
    if (!t || t.type !== 'expense' || t.isBalancing || t.splitParent || (typeof isTransferTx === 'function' && isTransferTx(t))) return;
    const d = new Date(t.date).getDate(); if (d >= 1 && d <= dni) { utr[d] += txCZK(t, D); maTx[d] = true; }
  });
  //  v12.68 (koncept knihy): Den po dni se píše v Týdnu; Měsíc ukazuje kalendář – klepnutím na den se otevře jeho týden.
  const prvni = (new Date(y, m, 1).getDay() + 6) % 7, dnesD = jeTed ? dnes.getDate() : 0;
  let kal = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'].map(x => `<span class="h">${x}</span>`).join('') + '<span></span>'.repeat(prvni);
  for (let d = 1; d <= dni; d++) {
    const pozn = !!(M.dny || {})[String(d)], minul = d <= doDne;
    kal += `<button type="button" class="${d === dnesD ? 'dnes' : ''}${minul ? '' : ' pak'}" onclick="knihaDenNaTyden(${d})" aria-label="${d}. ${CZ_M[m]}${maTx[d] ? ', útrata ' + _knKc(utr[d]) : ''}${pozn ? ', je zápis' : ''}">
      <b>${d}</b>${minul ? `<i>${maTx[d] ? _knKc(utr[d]).replace(/\s*Kč$/, '') : '·'}</i>` : ''}${pozn ? '<u aria-hidden="true">✎</u>' : ''}</button>`;
  }
  const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
  let radky = '';
  const KOLIK = 0, odDne = doDne + 1;   // v12.68: řádky dnů už se na Měsíci nekreslí
  for (let d = doDne; d >= odDne; d--) {
    const txt = (M.dny || {})[String(d)] || '', dnesni = jeTed && d === dnes.getDate();
    const pid = 'knDen_' + d;
    radky += `<div class="kn-den${dnesni ? ' dnes' : ''}">
      <label class="d" for="${pid}">${d}. ${DNY[new Date(y, m, d).getDay()]}${dnesni ? '<br><span style="font-weight:400">dnes</span>' : ''}</label>
      <input class="kn-pole" id="${pid}" type="text" maxlength="240" value="${_knE(txt)}" placeholder="${dnesni ? 'Napiš větu k dnešku…' : '…'}" ${ro ? 'disabled' : ''} onchange="knihaZapisDen('${ym}',${d},this.value)">
      <span style="display:flex;align-items:center;gap:6px">${dnesni ? knihaMicBtn(pid, 'věta k dnešku') : ''}<span class="kc" style="color:${maTx[d] ? 'var(--kp-text)' : 'var(--kp-tlum)'}">${maTx[d] ? '−' + _knKc(utr[d]) : 'bez útraty'}</span></span>
    </div>`;
  }
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div class="kn-h">${CZ_M[m]} ${y}</div>
      <div class="kn-pozn">${jeTed ? `${dnes.getDate()}. den z ${dni} · měsíc probíhá` : budouci ? 'Měsíc ještě nezačal – můžeš si napsat předsevzetí a úkoly.' : 'Uzavřený měsíc'}</div>
      <label class="kn-stitek" for="knPreds">Předsevzetí měsíce</label>
      <div class="kn-radek"><input class="kn-pole" id="knPreds" type="text" maxlength="200" value="${_knE(M.predsevzeti || '')}" placeholder="Co chceš tento měsíc s penězi udělat jinak?" ${ro ? 'disabled' : ''} onchange="knihaZapis('${ym}','predsevzeti',this.value)">${knihaMicBtn('knPreds', 'předsevzetí měsíce')}</div>
    </div>
    <div class="kn-papir">
      <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Kalendář měsíce</div>
      <div class="kn-pozn" style="margin-bottom:6px">Pod číslem dne je útrata (· = bez útraty), ✎ = máš zápis. Klepni na den – otevře se jeho týden, kde píšeš Den po dni.</div>
      <div class="kn-kal" data-noswipe="1">${kal}</div>${radky}
    </div>
    ${_knihaCasti && _knihaCasti.mesic ? `<div style="margin-top:8px">${_knihaCasti.mesic}</div>` : ''}
  </div>`;
}
function knihaListUkoly(D, m, y) {
  const ym = knihaYm(y, m), K = knihaData(), M = knihaMesic(ym), ro = knihaJenCteni();
  const dnesYm = knihaIso(new Date()).slice(0, 7), minuly = ym < dnesYm;
  const uk = knihaUkolyMesice(K.ukoly, ym, dnesYm);
  const radek = x => {
    const u = x.u, hot = x.stav === 'hotovo';
    const pozn = hot ? `hotovo ${+String(u.hotovo).slice(8, 10)}. ${+String(u.hotovo).slice(5, 7)}.`
      : x.stav === 'preneseno' ? 'nesplněno – přepsalo se do dalšího měsíce'
      : x.kolikrat > 0 ? `přepsáno z ${KNIHA_MES_2P[+u.od.slice(5, 7) - 1]}${u.od.slice(0, 4) !== ym.slice(0, 4) ? ' ' + u.od.slice(0, 4) : ''}${knihaKolikrat(x.kolikrat)}` : 'nový úkol';
    const tt = knihaTerminText(u, knihaIso(new Date()));
    return `<div class="kn-ukol"><input type="checkbox" id="knU_${u.id}" ${hot ? 'checked' : ''} ${ro || x.stav === 'preneseno' ? 'disabled' : ''} onchange="knihaUkolPrepni('${u.id}','${ym}')">
      <label for="knU_${u.id}"><span class="kn-ruka${hot ? ' hot' : ''}" style="display:block">${_knE(u.text)}</span><span style="font-size:.68rem;font-weight:700;color:var(--kp-tlum)">${pozn}</span>${tt.text ? `<span style="font-size:.68rem;font-weight:800;margin-left:8px;color:${tt.po ? '#a3231c' : 'var(--kp-text)'}">${tt.text}</span>` : ''}</label>
      ${ro ? '<span></span>' : `<button type="button" class="kn-x" aria-label="Smazat úkol" onclick="knihaUkolSmaz('${u.id}')">×</button>`}</div>`;
  };
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div class="kn-h">Úkolníček</div>
      <div class="kn-pozn">Co neodškrtneš, přepíše se samo do dalšího měsíce. Hotové úkoly zůstanou v měsíci, kdy se povedly.</div>
      <div style="margin-top:8px">${uk.length ? uk.map(radek).join('') : `<div class="kn-pozn" style="font-style:italic;padding:8px 0">${minuly ? 'V tomto měsíci žádné úkoly nebyly.' : 'Zatím žádný úkol.'}</div>`}</div>
      ${ro || minuly ? '' : `<label class="kn-stitek" for="knUkolNovy">Přidat úkol</label>
      <div class="kn-radek"><input class="kn-pole kn-ram" id="knUkolNovy" type="text" maxlength="200" placeholder="Co chceš zařídit…" onkeydown="if(event.key==='Enter'){event.preventDefault();knihaUkolPridej('${ym}')}">${knihaMicBtn('knUkolNovy', 'nový úkol')}</div>
      <div class="kn-radek" style="margin-top:8px"><label class="kn-pozn" for="knUkolTermin" style="white-space:nowrap">Termín (nepovinný)</label><input class="kn-pole kn-ram" id="knUkolTermin" type="date" style="flex:1;min-width:0;font-family:var(--kp-tisk);font-size:.82rem"><button type="button" class="kn-btn plny" onclick="knihaUkolPridej('${ym}')">Přidat</button></div>`}
    </div>
    <div class="kn-papir">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Volná stránka</div>${knihaMicBtn('knVolna', 'poznámka na volnou stránku')}</div>
      <label class="kn-pozn" for="knVolna">Na cokoli: nápady, výpočty, co chceš příště jinak. Patří k měsíci ${_knMes(ym).toLowerCase()}.</label>
      <textarea class="kn-pole" id="knVolna" rows="7" maxlength="4000" style="margin-top:6px" ${ro ? 'disabled' : ''} onchange="knihaZapis('${ym}','volna',this.value)">${_knE(M.volna || '')}</textarea>
    </div>
  </div>`;
}
function knihaListDluhy(D) {
  const K = knihaData(), ro = knihaJenCteni(), dnes = knihaIso(new Date());
  const app = (D.debts || []).filter(d => d && (Number(d.remaining) || 0) > 0);
  const appHTML = app.length ? app.map(d => {
    const tot = Number(d.total) || 0, zb = Number(d.remaining) || 0, pct = tot > 0 ? Math.max(0, Math.min(100, Math.round((tot - zb) / tot * 100))) : 0;
    return `<div class="kn-dluh"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="kn-ruka" style="font-weight:700">${_knE(d.name || 'Půjčka')}</span><span style="font-size:.9rem;font-weight:800;white-space:nowrap">zbývá ${_knKc(zb)}</span></div>
      ${tot > 0 ? `<div class="kn-prouzek" role="img" aria-label="Splaceno ${pct} %"><span style="width:${pct}%"></span></div>` : ''}
      <div class="kn-pozn">${d.creditor ? _knE(d.creditor) + ' · ' : ''}${tot > 0 ? `splaceno ${pct} % z ${_knKc(tot)}` : ''}${d.payment ? ` · splátka ${_knKc(d.payment)}` : ''}</div></div>`;
  }).join('') : `<div class="kn-pozn" style="font-style:italic;padding:6px 0">V kartě Půjčky nemáš žádný nesplacený dluh.</div>`;
  const moje = K.dluhy.filter(Boolean);
  const karta = d => {
    const zb = knihaDluhZbyva(d), spl = knihaDluhSplaceno(d), pct = d.castka > 0 ? Math.min(100, Math.round(spl / d.castka * 100)) : 0, hot = zb <= 0;
    return `<div class="kn-dluh" style="">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span><span class="kn-ruka" style="font-weight:700">${_knE(d.kdo)}</span> <span style="font-size:.68rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;border:1.5px solid currentColor;border-radius:5px;padding:1px 6px;color:var(--kp-tlum)">${d.smer === 'dluzi' ? 'dluží mně' : 'dlužím já'}</span></span>
        <span style="font-size:.9rem;font-weight:800;white-space:nowrap">${hot ? '' : 'zbývá ' + _knKc(zb)}</span></div>
      ${hot ? `<div style="display:flex;justify-content:center;padding:14px 0">${typeof razGuma === 'function' ? razGuma('SPLACENO', d.splatky.length ? (x => `${+x.slice(8, 10)}. ${+x.slice(5, 7)}. ${x.slice(0, 4)}`)(d.splatky.map(s => String(s.d)).sort().pop()) : '') : 'vyrovnáno ✓'}</div>` : ''}
      <div class="kn-prouzek" role="img" aria-label="Splaceno ${pct} %"><span style="width:${pct}%"></span></div>
      <div class="kn-pozn">půjčeno ${_knKc(d.castka)} · ${+d.od.slice(8, 10)}. ${+d.od.slice(5, 7)}. ${d.od.slice(0, 4)}${d.pozn ? ' · ' + _knE(d.pozn) : ''}</div>
      ${d.splatky.length ? `<div style="margin-top:6px">${d.splatky.map((s, i) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.78rem;border-top:1px dotted var(--kp-linka);min-height:34px"><span>${+String(s.d).slice(8, 10)}. ${+String(s.d).slice(5, 7)}. ${String(s.d).slice(0, 4)}</span><span style="margin-left:auto;font-weight:700">${_knKc(s.kc)}</span>${ro ? '' : `<button type="button" class="kn-x" style="width:34px;height:34px" aria-label="Smazat splátku" onclick="knihaSplatkaSmaz('${d.id}',${i})">×</button>`}</div>`).join('')}</div>` : ''}
      ${ro ? '' : `<div class="kn-radek" style="margin-top:8px;flex-wrap:wrap">
        ${hot ? '' : `<label for="knSpl_${d.id}" class="kn-pozn" style="flex-basis:100%">Splátka – libovolná částka</label>
        <input class="kn-pole kn-ram" id="knSpl_${d.id}" type="text" inputmode="decimal" placeholder="Kč" style="flex:1;min-width:80px;font-family:var(--kp-tisk);font-size:.9rem">
        <input class="kn-pole kn-ram" id="knSplD_${d.id}" type="date" value="${dnes}" aria-label="Datum splátky" style="flex:1;min-width:130px;font-family:var(--kp-tisk);font-size:.82rem">
        <button type="button" class="kn-btn plny" onclick="knihaSplatka('${d.id}')">Zapsat</button>`}
        <button type="button" class="kn-btn maly" style="margin-left:auto" onclick="knihaDluhSmaz('${d.id}')">Smazat záznam</button></div>`}
    </div>`;
  };
  const dluzim = moje.filter(d => d.smer !== 'dluzi').reduce((a, d) => a + knihaDluhZbyva(d), 0), dluzi = moje.filter(d => d.smer === 'dluzi').reduce((a, d) => a + knihaDluhZbyva(d), 0);
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div class="kn-h">Dlužníček</div>
      <div class="kn-pozn">Půjčky z karty Půjčky a vedle nich dluhy mimo banku – rodina, známí, kolegové.</div>
      <span class="kn-stitek">Z karty Půjčky</span>
      ${appHTML}
      ${(D.debts || []).filter(d => d && Number(d.total) > 0 && !((Number(d.remaining) || 0) > 0)).map(d => `<div class="kn-dluh"><span class="kn-ruka" style="font-weight:700">${_knE(d.name || 'Půjčka')}</span><div style="display:flex;justify-content:center;padding:12px 0">${typeof razGuma === 'function' ? razGuma('SPLACENO', _knKc(d.total)) : 'splaceno ✓'}</div></div>`).join('')}
      <button type="button" class="kn-btn maly" style="margin-top:8px" onclick="showPage('dluhy')">Otevřít Půjčky (splátky, úroky)</button>
    </div>
    <div class="kn-papir">
      <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Mimo banku</div>
      <div class="kn-pozn">${moje.length ? `Dlužím já: <b>${_knKc(dluzim)}</b> · dluží mně: <b>${_knKc(dluzi)}</b>. Tyto záznamy žijí jen v Deníku – nepočítají se do půjček ani do čistého jmění.` : 'Kdo komu a kolik. Splátku zapíšeš v libovolné výši, kdykoli přijde.'}</div>
      ${moje.sort((a, b) => (knihaDluhZbyva(b) > 0) - (knihaDluhZbyva(a) > 0)).map(karta).join('')}
      ${ro ? '' : `<span class="kn-stitek">Nový záznam</span>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div><label class="kn-pozn" for="knDluhKdo">Kdo</label><input class="kn-pole kn-ram" id="knDluhKdo" type="text" maxlength="60" placeholder="např. brácha"></div>
        <div><label class="kn-pozn" for="knDluhKc">Kolik (Kč)</label><input class="kn-pole kn-ram" id="knDluhKc" type="text" inputmode="decimal" placeholder="5 000" style="font-family:var(--kp-tisk);font-size:.9rem"></div>
        <div><label class="kn-pozn" for="knDluhSmer">Směr</label><select class="kn-pole kn-ram" id="knDluhSmer" style="font-family:var(--kp-tisk);font-size:.86rem"><option value="dluzim">dlužím já</option><option value="dluzi">dluží mně</option></select></div>
        <div><label class="kn-pozn" for="knDluhPozn">Poznámka</label><input class="kn-pole kn-ram" id="knDluhPozn" type="text" maxlength="160" placeholder="na co, do kdy"></div>
      </div>
      <button type="button" class="kn-btn plny" style="margin-top:10px;width:100%" onclick="knihaDluhPridej()">Zapsat do dlužníčku</button>`}
    </div>
  </div>`;
}
function knihaListKonec(D, m, y) {
  const ym = knihaYm(y, m), M = knihaMesic(ym), ro = knihaJenCteni();
  const txs = getTx(m, y, D) || [], inc = Math.round(incSum(txs, D)), exp = Math.round(expSum(txs, D)), s = inc - exp;
  const dnes = new Date(), jeTed = dnes.getFullYear() === y && dnes.getMonth() === m;
  const volba = (v, t) => `<label class="${M.splneno === v ? 'vyb' : ''}"><input type="radio" name="knSpl" ${M.splneno === v ? 'checked' : ''} ${ro ? 'disabled' : ''} onclick="knihaSplneno('${ym}','${v}')" style="accent-color:var(--kp-text);width:18px;height:18px;margin:0">${t}</label>`;
  return `<div class="kn-obal"><div class="kn-papir">
    <div class="kn-h">Jak dopadl ${CZ_M[m].toLowerCase()}</div>
    <div class="kn-pozn">${jeTed ? 'Měsíc ještě běží – vyhodnocení si dopiš po jeho konci.' : 'Stačí pár slov. Za rok si to rád přečteš.'}</div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:4px 14px;font-size:.84rem;border:1px solid var(--kp-linka);border-radius:8px;padding:10px 12px;margin-top:10px;background:var(--kp-pole)">
      <span>Příjmy</span><b style="text-align:right">${_knKc(inc)}</b><span>Výdaje</span><b style="text-align:right">${_knKc(exp)}</b>
      <span style="border-top:1px dashed var(--kp-linka);padding-top:5px">${s >= 0 ? 'Zbylo' : 'Chybělo'}</span><b style="text-align:right;border-top:1px dashed var(--kp-linka);padding-top:5px">${_knKc(Math.abs(s))}</b></div>
    <span class="kn-stitek">Předsevzetí${M.predsevzeti ? ` „${_knE(M.predsevzeti)}“` : ' (žádné jsi nenapsal)'}</span>
    ${M.predsevzeti ? `<div class="kn-volba" role="radiogroup" aria-label="Splnění předsevzetí">${volba('ano', 'splněno')}${volba('napul', 'napůl')}${volba('ne', 'ne')}</div>` : ''}
    <label class="kn-stitek" for="knPovedlo">Co se povedlo</label>
    <div class="kn-radek" style="align-items:flex-start"><textarea class="kn-pole" id="knPovedlo" rows="3" maxlength="400" ${ro ? 'disabled' : ''} onchange="knihaZapis('${ym}','povedlo',this.value)">${_knE(M.povedlo || '')}</textarea>${knihaMicBtn('knPovedlo', 'co se povedlo')}</div>
    <label class="kn-stitek" for="knJinak">Co příště jinak</label>
    <div class="kn-radek" style="align-items:flex-start"><textarea class="kn-pole" id="knJinak" rows="3" maxlength="400" ${ro ? 'disabled' : ''} onchange="knihaZapis('${ym}','jinak',this.value)">${_knE(M.jinak || '')}</textarea>${knihaMicBtn('knJinak', 'co příště jinak')}</div>
  </div>
  <div class="kn-papir">
    <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Na papír</div>
    <div class="kn-pozn" style="margin-bottom:8px">Otevře se tisk telefonu nebo počítače, formát A5. Jako tiskárnu jde zvolit „Uložit jako PDF“.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button type="button" class="kn-btn plny" onclick="knihaTisk('mesic')">Vytisknout ${CZ_M[m].toLowerCase()}</button>
      <button type="button" class="kn-btn" onclick="knihaTisk('sablona')">Prázdná šablona pro tužku</button>
      <button type="button" class="kn-btn" style="grid-column:1/-1" onclick="knihaTisk('rok')">Celý rok ${y} jako kniha (PDF)</button>
    </div>
  </div></div>`;
}

// ── kniha ────────────────────────────────────────────────────────────
//  v12.64 (Milan: „nevypadá to jako kniha · otáčení listů je nepřirozené a rychlé · na začátku by měla být kniha
//  zavřená s možností zadat PIN · při přiblížení dvěma prsty už nemůžu pohybovat do stran“):
//  • při vstupu do Deníku je kniha ZAVŘENÁ (desky, případně PIN) – otevře se otočením desek
//  • první stránka po otevření = vnitřní strana desek s OBSAHEM
//  • barevné záložky po pravém okraji stránky místo karet nahoře
//  • list se otáčí ZA PRSTEM, po puštění za třetinou se dotočí (~0,6 s), jinak se vrátí
//  • při přiblížení se stránkou jen posouvá (listuje se až při normální velikosti)
let _knihaOtevrena = false;   // kniha otevřená (desky odklopené) – zavře se při odchodu z Deníku
let _knihaObsahStr = false;   // ukazuje se vnitřní strana desek s obsahem
function knihaListHTML(id, D, m, y) {
  const starobyla = h => `<div class="denik-book">${h}</div>`;
  if (id === 'mesic') return knihaListMesic(D, m, y);
  if (id === 'tyden') return knihaListTyden(D, m, y);
  if (id === 'cisla') return starobyla(_knihaCasti.cisla || '');
  if (id === 'ukoly') return knihaListUkoly(D, m, y);
  if (id === 'dluhy') return knihaListDluhy(D);
  if (id === 'barvy') return knihaListBarvy(D, m, y);
  if (id === 'obalky') return knihaListObalky(D, m, y);
  if (id === 'utraty') return `<div class="kn-obal"><div class="kn-papir">
      <div class="kn-h">Útraty a zápisky</div>
      <div class="kn-pozn" style="margin-bottom:6px">Největší výdaje měsíce. Klepni na výdaj a připiš si, proč to bylo a jestli to stálo za to. ✎ = počet zápisů.</div>
      ${_knihaCasti.vydaje || ''}
    </div></div>`;
  if (id === 'konec') return `<div class="kn-skup">${knihaListKonec(D, m, y)}${_knihaCasti.hodnoceni || ''}</div>`;
  if (id === 'kronika') return `<div class="kn-skup">${_knihaCasti.kronika || ''}
    <div class="kn-kap"><span>Kapitola IV</span>Rok v číslech</div>
    <div class="kn-obal"><div class="kn-papir"><div class="kn-pozn">Celý rok ${y} na jedné stránce – příjmy, výdaje, dny bez útraty, splněná předsevzetí.</div>
      <button type="button" class="kn-btn" style="margin-top:8px" onclick="knihaOhlednuti(${y})">Roční ohlédnutí ${y}</button></div></div>${typeof razitkaSbirkaHTML === 'function' ? razitkaSbirkaHTML(D, y) : ''}</div>`;
  return '';
}
function knihaRender(el, casti, D, m, y) {
  knihaStyl();
  _knihaCasti = casti || {};
  const cfg = knihaCfg(); knihaNactiPismo(cfg.pismo);
  if (_knihaList < 0 || _knihaList >= KNIHA_LISTY.length) _knihaList = 0;
  if (knihaZamceno() || (!_knihaOtevrena && !knihaJenCteni())) { el.innerHTML = knihaObalkaHTML(cfg, y); return; }
  const L = KNIHA_LISTY[_knihaList], obs = _knihaObsahStr;
  //  v12.68 (Milan: „pořád nevidím na PC dvoustránku… stejná výška každé stránky“): na širokém displeji dvě stránky
  //  vedle sebe – (obsah | Měsíc), (Týden | Čísla), (Úkoly | Dluhy), (Barvy | Obálky), (Vyhodnocení | Kronika).
  _knihaDvoj = knihaDvoustrana(el);
  const strL = _knihaDvoj ? knihaLevaStrana() : -1;
  const strHTML = i => i === 0 ? knihaVnitrniDesky(D, m, y) : i > KNIHA_LISTY.length
    ? `<div class="kn-obal"><div class="kn-papir"><div class="kn-pozn" style="text-align:center;margin-top:30%;font-style:italic">— konec knihy ${CZ_M[m].toLowerCase()} —</div></div></div>`
    : knihaListHTML(KNIHA_LISTY[i - 1].id, D, m, y);
  const telo = _knihaDvoj ? strHTML(strL + 1) : obs ? knihaVnitrniDesky(D, m, y) : knihaListHTML(L.id, D, m, y);
  const dnes = new Date(), jeTed = dnes.getFullYear() === y && dnes.getMonth() === m;
  const dalsi = knihaDalsiList(_knihaList, 1, KNIHA_LISTY.length), pred = knihaDalsiList(_knihaList, -1, KNIHA_LISTY.length);
  const jm = (x, dir) => x.zavrit ? 'Zavřít' : x.mesic ? CZ_M[(m + dir + 12) % 12] : x.obsah ? 'Obsah' : KNIHA_LISTY[x.list].nazev;
  el.innerHTML = `<div class="kniha" data-skin="${cfg.skin}" data-papir="${cfg.skin !== 'starobyla' && !KNIHA_SKINY[cfg.skin].tmavy ? 1 : 0}" style="${knihaPromenne(cfg)}">
    <div class="kn-lista">
      ${knihaJenCteni() ? '' : `<button type="button" class="kn-tl" onclick="knihaZavri()" aria-label="Zavřít knihu">📕 Zavřít</button>`}
      <span class="kn-mes">${CZ_M[m]} ${y}</span>
      ${jeTed ? '' : `<button type="button" class="kn-tl" onclick="knihaZalozka()" aria-label="Záložka – zpět na běžící měsíc">🔖 Dnes</button>`}
      <button type="button" class="kn-tl" onclick="knihaHledani()" aria-label="Hledat v zápiscích">🔍</button>
      <button type="button" class="kn-tl" onclick="knihaVzhled()" aria-label="Vzhled knihy">🎨</button>
    </div>
    <div class="kn-kniha">
      ${_knihaDvoj ? `<div class="kn-dvoj">
        <div class="kn-strana lev" id="knihaStranaL"><div class="kn-telo" id="knihaTeloL">${strHTML(strL)}</div></div>
        <div class="kn-strana prava" id="knihaStrana"><div class="kn-telo" id="knihaTelo">${telo}</div></div>
      </div>` : `<div class="kn-strana" id="knihaStrana"><div class="kn-telo" id="knihaTelo">${telo}</div></div>`}
      <div class="kn-zalozky" role="tablist" aria-label="Záložky knihy" data-noswipe="1">
        <button type="button" class="kn-zal obsah" ${obs ? 'aria-current="page"' : ''} onclick="knihaNaObsah()">Obsah</button>
        ${KNIHA_LISTY.map((l, i) => `<button type="button" class="kn-zal" style="--zb:${l.barva}" ${!obs && i === _knihaList ? 'aria-current="page"' : ''} aria-label="${l.nazev}" onclick="knihaNaList(${i})">${l.kr}</button>`).join('')}
      </div>
    </div>
    <div class="kn-nav">
      <button type="button" class="kn-tl" onclick="knihaListuj(-1)">${KN_IKO.vlevo}${_knihaDvoj ? jm(knihaCil(-1), -1) : obs ? 'Zavřít' : jm(pred, -1)}</button>
      <span class="st">${_knihaDvoj ? `strany ${strL + 1}–${strL + 2} z ${KNIHA_LISTY.length + 1}` : obs ? 'obsah' : `list ${_knihaList + 1} z ${KNIHA_LISTY.length}`}${_knihaDvoj ? '' : ' · táhni prstem'}</span>
      <button type="button" class="kn-tl" onclick="knihaListuj(1)">${_knihaDvoj ? jm(knihaCil(1), 1) : obs ? KNIHA_LISTY[0].nazev : jm(dalsi, 1)}${KN_IKO.vpravo}</button>
    </div>
  </div>`;
  knihaTahy(el);
  if (_knihaAnim) { const t = document.getElementById('knihaTelo'); _knihaAnim = 0; if (t && t.animate) t.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
}
//  Desky zavřené knihy (a PIN, když je zámek).
let _knihaPin = '';
function knihaObalkaHTML(cfg, y) {
  const zam = knihaZamceno();
  _knihaPin = '';
  return `<div class="kniha" data-skin="${cfg.skin}" style="${knihaPromenne(cfg)}"><div class="kn-zavrena">
    <button type="button" class="kn-desky${zam ? ' mala' : ''}" id="knihaDesky" onclick="${zam ? "document.getElementById('knPin')&&document.getElementById('knPin').focus()" : 'knihaOtevri()'}" aria-label="${zam ? 'Deník je zamčený – zadej PIN' : 'Otevřít knihu'}">
      <span style="font-size:.78rem;letter-spacing:.4em;text-transform:uppercase">FinanceFlow</span>
      <span class="t">Deník</span><span style="width:90px;height:1px;background:#d9bd78;opacity:.7"></span><span class="r">${y}</span>
      <span class="z" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d9bd78" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 ${zam ? '8 0v3' : '7.6-1.5'}"></path></svg></span>
    </button>
    ${zam ? `<div class="kn-pin">
      <label for="knPin" style="font-size:.9rem;color:var(--text)">${cfg.zamek === 'app' ? 'Zadej PIN, kterým odemykáš aplikaci' : 'Zadej PIN deníku'}</label>
      <div class="tecky" id="knPinTecky" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <input id="knPin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="PIN" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none" oninput="knihaPinVstup(this.value)" onkeydown="if(event.key==='Enter')knihaOdemkni()">
      <div class="kn-klav">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(c => c ? `<button type="button" ${c === '⌫' ? 'aria-label="Smazat číslici"' : ''} onclick="knihaPinKlik('${c}')">${c}</button>` : '<span></span>').join('')}</div>
      <div id="knPinChyba" style="font-size:.8rem;font-weight:700;color:#f87171;min-height:20px" role="alert"></div>
      <button type="button" class="kn-tl" style="min-width:160px;justify-content:center" onclick="knihaOdemkni()">Odemknout</button>
    </div>` : `<button type="button" class="kn-tl" style="min-width:180px;justify-content:center;font-size:.9rem" onclick="knihaOtevri()">Otevřít knihu</button>
      <div style="font-size:.76rem;color:#a8aec8;text-align:center;max-width:290px">Zámek s PINem zapneš ve Vzhledu knihy (🎨).</div>`}
  </div></div>`;
}
function knihaPinTecky() {
  const t = document.getElementById('knPinTecky'); if (!t) return;
  const n = Math.max(4, _knihaPin.length);
  t.innerHTML = Array.from({ length: Math.min(12, n) }, (_, i) => `<span class="${i < _knihaPin.length ? 'p' : ''}"></span>`).join('');
}
function knihaPinKlik(c) {
  _knihaPin = c === '⌫' ? _knihaPin.slice(0, -1) : (_knihaPin + c).slice(0, 12);
  const i = document.getElementById('knPin'); if (i) i.value = _knihaPin;
  const ch = document.getElementById('knPinChyba'); if (ch) ch.textContent = '';
  knihaPinTecky(); knihaPinZkus(false);
}
function knihaPinVstup(v) { _knihaPin = String(v || '').replace(/\D/g, '').slice(0, 12); knihaPinTecky(); knihaPinZkus(false); }
//  Od 4 číslic se PIN zkouší sám (bez hlášky) – kdo má delší PIN, prostě píše dál.
async function knihaPinZkus(nahlas) {
  const cil = knihaZamekCil(knihaCfg()), pin = _knihaPin;
  if (pin.length >= 4 && cil && await knihaHash(pin) === cil) { _knihaOdemceno = true; _knihaPin = ''; knihaOtevri(); return true; }
  if (nahlas) { _knihaPin = ''; const i = document.getElementById('knPin'); if (i) i.value = ''; knihaPinTecky(); const ch = document.getElementById('knPinChyba'); if (ch) ch.textContent = 'Nesprávný PIN'; }
  return false;
}
//  Otevření: desky se odklopí kolem hřbetu (0,8 s), pak vnitřní strana desek s obsahem.
function knihaOtevri() {
  const d = document.getElementById('knihaDesky');
  const klid = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hotovo = () => { _knihaOtevrena = true; _knihaObsahStr = true; _knihaAnim = 1; if (typeof renderDenik === 'function') renderDenik(); };
  if (!d || !d.animate || klid) { hotovo(); return; }
  const a = d.animate([{ transform: 'perspective(1400px) rotateY(0deg)', opacity: 1 }, { transform: 'perspective(1400px) rotateY(-100deg)', opacity: .2 }], { duration: 800, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  a.onfinish = hotovo;
}
function knihaZavri() {
  _knihaOtevrena = false; _knihaObsahStr = false;
  if (knihaCfg().zamek !== 'ne') _knihaOdemceno = false;
  knihaOknoZavri();
  if (typeof renderDenik === 'function') renderDenik();
}
//  Odchod z Deníku (showPage) = kniha se zavře a zamkne; při příštím vstupu jsou vidět desky.
function knihaPriOdchodu() { if (_knihaOtevrena || _knihaOdemceno) { _knihaOtevrena = false; _knihaObsahStr = false; if (knihaCfg().zamek !== 'ne') _knihaOdemceno = false; } }
function knihaNaObsah() { _knihaObsahStr = true; knihaOknoZavri(); renderDenik(); knihaNahoru(); }
//  Vnitřní strana desek: listy měsíce s čísly stránek, konec knihy a skok na jiný měsíc roku.
function knihaVnitrniDesky(D, m, y) {
  const K = knihaData(), dnes = new Date(), dnesYm = knihaIso(dnes).slice(0, 7);
  const R = knihaObsahRoku(D, y, dnes, K);
  const otevrene = knihaUkolyMesice(K.ukoly, dnesYm, dnesYm).filter(x => x.stav === 'otevreny').length;
  const dluhu = K.dluhy.filter(d => d && knihaDluhZbyva(d) > 0).length;
  const pozn = { ukoly: otevrene ? `${otevrene} otevřených` : '', dluhy: dluhu ? `${dluhu} otevřených` : '' };
  return `<div class="kn-obal"><div class="kn-papir">
    <div class="kn-h" style="font-size:calc(2rem*var(--kp-fs))">Obsah</div>
    <span class="kn-stitek" style="margin-top:2px">${CZ_M[m]} ${y}</span>
    ${KNIHA_LISTY.map((l, i) => `<button type="button" class="kn-ob-radek" onclick="knihaNaList(${i})"><span style="width:10px;height:10px;border-radius:3px;background:${l.barva};flex:none" aria-hidden="true"></span><span>${l.nazev}${pozn[l.id] ? ` <span style="font-size:.74rem;color:var(--kp-tlum)">· ${pozn[l.id]}</span>` : ''}</span><span class="tc"></span><span>${i + 1}</span></button>`).join('')}
    <span class="kn-stitek">Na konci knihy</span>
    <button type="button" class="kn-ob-radek" onclick="knihaOhlednuti(${y})"><span>Roční ohlédnutí ${y}</span><span class="tc"></span><span>R</span></button>
    <span class="kn-stitek">Jiný měsíc</span>
    <div class="kn-mesice">${R.map(r => `<button type="button" class="${r.stav === 'probiha' ? 'ted' : ''}" ${r.m === m ? 'aria-current="page"' : ''} onclick="knihaNaMesic(${y},${r.m},0)" style="${r.stav === 'budouci' && !r.zapsano ? 'opacity:.5' : ''}">${CZ_M[r.m].slice(0, 3)}</button>`).join('')}</div>
    <div style="display:flex;justify-content:space-between;margin-top:8px"><button type="button" class="kn-btn maly" onclick="knihaObsah(${y - 1});" aria-label="Obsah předchozího roku">${KN_IKO.vlevo}${y - 1}</button><button type="button" class="kn-btn maly" onclick="knihaObsah(${y + 1})" aria-label="Obsah dalšího roku">${y + 1}${KN_IKO.vpravo}</button></div>
    <div class="kn-ruka" style="margin-top:12px;font-size:calc(1.1rem*var(--kp-fs));transform:rotate(-1deg)">Klepni na řádek, nebo listuj tahem prstu.</div>
  </div></div>`;
}
//  Otočení listu. Pod listem se ukáže „další stránka“ (papír s nadpisem), list se otáčí kolem hřbetu
//  a po dotočení se nový list vykreslí na jeho místě.
let _knihaAnim = 0;
let _knihaDvoj = false;   // v12.68: posledně vykreslená jako dvoustrana
function knihaDvoustrana(el) {
  const w = (el && el.clientWidth) || (typeof window !== 'undefined' ? (window.innerWidth || 0) - 260 : 0);
  return w >= 860;
}
//  Stránky: 0 = obsah (vnitřní desky), 1… = listy. Dvoustrana začíná sudou stránkou.
function knihaLevaStrana() { const p = _knihaObsahStr ? 0 : _knihaList + 1; return p - (p % 2); }
function knihaCil(dir) {
  if (_knihaDvoj) {
    const L = knihaLevaStrana(), T = L + 2 * dir, n = KNIHA_LISTY.length + 1;
    if (T < 0) return { zavrit: true };
    if (T >= n) return { list: 0, mesic: 1 };
    return T === 0 ? { list: 0, mesic: 0, obsah: true } : { list: T - 1, mesic: 0 };
  }
  if (_knihaObsahStr) return dir > 0 ? { list: 0, mesic: 0, obsahVen: true } : { zavrit: true };
  return knihaDalsiList(_knihaList, dir, KNIHA_LISTY.length);
}
function knihaCilNazev(x) {
  if (x.zavrit) return 'Desky';
  if (x.obsah) return 'Obsah';
  if (x.mesic) { const mm = (S.curMonth + x.mesic + 12) % 12; return `${CZ_M[mm]} · ${KNIHA_LISTY[x.list].nazev}`; }
  return KNIHA_LISTY[x.list].nazev;
}
function knihaProved(x) {
  if (x.zavrit) { knihaZavri(); return; }
  _knihaObsahStr = !!x.obsah; _knihaList = x.list; _knihaAnim = 1;
  if (x.mesic) changeMonth(x.mesic); else renderDenik();
  knihaNahoru();
}
function knihaPodklad(x, dir) {
  const vlevo = _knihaDvoj && dir < 0;   // v12.68: na dvoustraně se dozadu otáčí levá stránka
  const st = document.getElementById(vlevo ? 'knihaStranaL' : 'knihaStrana'), t = document.getElementById(vlevo ? 'knihaTeloL' : 'knihaTelo'); if (!st || !t) return null;
  let p = document.getElementById('knihaPod'); if (p) p.remove();
  p = document.createElement('div'); p.id = 'knihaPod'; p.className = 'kn-pod';
  p.style.height = Math.min(t.offsetHeight, Math.max(360, (window.innerHeight || 700) - 40)) + 'px';
  p.innerHTML = `<div class="kn-obal" style="height:100%;box-sizing:border-box"><div class="kn-papir" style="height:100%;box-sizing:border-box"><div class="kn-h">${_knE(knihaCilNazev(x))}</div><div class="kn-pozn">${x.zavrit ? 'zavírám knihu…' : 'otáčím list…'}</div></div></div>`;
  st.insertBefore(p, t);
  return p;
}
function knihaUhel(t, dir, pr) {   // pr 0..1 = jak daleko je list otočený
  t.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
  t.style.transform = `perspective(1600px) rotateY(${(dir > 0 ? -1 : 1) * 180 * pr}deg)`;
  t.style.boxShadow = `0 0 ${Math.round(30 * Math.sin(Math.PI * pr))}px rgba(0,0,0,${(.45 * Math.sin(Math.PI * pr)).toFixed(2)})`;
}
function knihaDotoc(t, dir, od, doP, ms, hotovo) {
  const klid = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (klid || !(typeof requestAnimationFrame === 'function')) { knihaUhel(t, dir, doP); hotovo(); return; }
  const t0 = performance.now(), ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const krok = now => { const u = Math.min(1, (now - t0) / ms); knihaUhel(t, dir, od + (doP - od) * ease(u)); if (u < 1) requestAnimationFrame(krok); else hotovo(); };
  requestAnimationFrame(krok);
}
function knihaListuj(dir) {
  const x = knihaCil(dir), t = document.getElementById(_knihaDvoj && dir < 0 ? 'knihaTeloL' : 'knihaTelo');
  if (!t || _knihaTah.bezi) { knihaProved(x); return; }
  _knihaTah.bezi = true; knihaPodklad(x, dir);
  knihaDotoc(t, dir, 0, 1, 650, () => { _knihaTah.bezi = false; knihaProved(x); });
}
function knihaNahoru() { const k = document.querySelector('#denikContent .kniha'); if (k && k.scrollIntoView) { try { const r = k.getBoundingClientRect(); if (r.top < 0) k.scrollIntoView({ block: 'start' }); } catch (e) {} } }
function knihaNaList(i) { if (i === _knihaList && !_knihaObsahStr) return; _knihaObsahStr = false; _knihaList = i; _knihaAnim = 1; renderDenik(); knihaNahoru(); }
function knihaNaMesic(y, m, list) {
  if (typeof list === 'number') _knihaList = list;
  _knihaObsahStr = false;
  S.curYear = y; S.curMonth = m;
  if (typeof updateMLabel === 'function') updateMLabel();
  knihaOknoZavri();
  if (typeof _rp_force === 'function') _rp_force(); else renderDenik();
}
function knihaZalozka() { const d = new Date(); knihaNaMesic(d.getFullYear(), d.getMonth(), 0); }
//  Tažení prstem: list jde za prstem. Nelistuje se nad vodorovně posuvným obsahem (grafy, Osa života),
//  poli pro psaní, záložkami – a když je stránka přiblížená dvěma prsty (to je posun, ne listování).
const _knihaTah = { bezi: false };
function knihaPriblizeno() { const v = typeof window !== 'undefined' && window.visualViewport; return !!(v && v.scale > 1.04); }
function knihaTahy(el) {
  const t = el.querySelector('#knihaTelo'); if (!t || t._knTahy) return; t._knTahy = 1;
  const zoomTrida = () => t.classList.toggle('zoom', knihaPriblizeno());
  zoomTrida();
  if (window.visualViewport && !window._knihaVV) { window._knihaVV = 1; window.visualViewport.addEventListener('resize', () => { const n = document.getElementById('knihaTelo'); if (n) n.classList.toggle('zoom', knihaPriblizeno()); }); }
  let x0 = 0, y0 = 0, t0 = 0, rezim = null, dir = 0, pr = 0, w = 1, cil = null;
  const blok = n => {
    for (let e = n; e && e !== t; e = e.parentElement) {
      if (e.dataset && e.dataset.noswipe) return true;
      const tg = e.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || tg === 'CANVAS') return true;
      if (e.scrollWidth > e.clientWidth + 8) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    }
    return false;
  };
  t.addEventListener('touchstart', e => {
    rezim = null;
    if (_knihaTah.bezi || e.touches.length !== 1 || knihaPriblizeno() || blok(e.target)) { rezim = 'nic'; return; }
    const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; t0 = Date.now(); w = Math.max(200, t.offsetWidth);
  }, { passive: true });
  t.addEventListener('touchmove', e => {
    if (rezim === 'nic' || e.touches.length !== 1) { if (rezim === 'list') { rezim = 'nic'; knihaUhel(t, dir, 0); const p = document.getElementById('knihaPod'); if (p) p.remove(); } return; }
    const p = e.touches[0], dx = p.clientX - x0, dy = p.clientY - y0;
    if (!rezim) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) { rezim = 'list'; dir = dx < 0 ? 1 : -1; cil = knihaCil(dir); knihaPodklad(cil, 1); }
      else if (Math.abs(dy) > 12) rezim = 'nic';
      return;
    }
    pr = Math.max(0, Math.min(1, (dir > 0 ? -dx : dx) / w));
    knihaUhel(t, dir, pr);
  }, { passive: true });
  t.addEventListener('touchend', e => {
    if (rezim !== 'list') { rezim = null; return; }
    rezim = null;
    const rychlost = Math.abs(pr * w) / Math.max(1, Date.now() - t0);     // px/ms
    if (pr > .33 || (rychlost > .55 && pr > .1)) {
      _knihaTah.bezi = true;
      knihaDotoc(t, dir, pr, 1, Math.round(150 + 450 * (1 - pr)), () => { _knihaTah.bezi = false; knihaProved(cil); });
    } else {
      _knihaTah.bezi = true;
      knihaDotoc(t, dir, pr, 0, 280, () => { _knihaTah.bezi = false; t.style.transform = ''; t.style.boxShadow = ''; const p = document.getElementById('knihaPod'); if (p) p.remove(); });
    }
  }, { passive: true });
  t.addEventListener('touchcancel', () => { if (rezim === 'list') { knihaUhel(t, dir, 0); t.style.transform = ''; const p = document.getElementById('knihaPod'); if (p) p.remove(); } rezim = null; }, { passive: true });
}

// ── okna: obsah, hledání, vzhled ─────────────────────────────────────
function knihaOkno(druh, html) {
  knihaStyl(); knihaOknoZavri();
  const cfg = knihaCfg(), o = document.createElement('div');
  o.id = 'knihaOkno'; o.dataset.druh = druh; o.className = 'kniha'; o.dataset.skin = cfg.skin; o.style.cssText = knihaPromenne(cfg);
  o.innerHTML = `<div class="kn-obal"><div class="kn-papir">${html}</div></div>`;
  o.addEventListener('click', e => { if (e.target === o) knihaOknoZavri(); });
  document.body.appendChild(o);
  return o;
}
function knihaOknoZavri() { const o = document.getElementById('knihaOkno'); if (o) o.remove(); }
const _knZavrit = '<button type="button" class="kn-x" aria-label="Zavřít" onclick="knihaOknoZavri()" style="position:absolute;right:6px;top:6px;font-size:1.4rem">×</button>';
let _knihaObsahRok = null;
function knihaObsah(rok) {
  const D = getData(), y = rok || S.curYear; _knihaObsahRok = y;
  const R = knihaObsahRoku(D, y, new Date(), knihaData());
  const otevrene = knihaUkolyMesice(knihaData().ukoly, knihaIso(new Date()).slice(0, 7), knihaIso(new Date()).slice(0, 7)).filter(x => x.stav === 'otevreny').length;
  knihaOkno('obsah', `${_knZavrit}
    <span class="kn-stitek" style="margin-top:0">Finanční deník</span>
    <div style="display:flex;align-items:center;gap:8px"><button type="button" class="kn-btn maly" aria-label="Předchozí rok" onclick="knihaObsah(${y - 1})">${KN_IKO.vlevo}</button><div class="kn-h" style="margin:0">Rok ${y}</div><button type="button" class="kn-btn maly" aria-label="Další rok" onclick="knihaObsah(${y + 1})">${KN_IKO.vpravo}</button></div>
    <div class="kn-pozn" style="margin:4px 0 8px">Klepni na měsíc a kniha se na něm otevře.</div>
    ${R.map(r => {
      const ted = r.stav === 'probiha', prazdny = r.stav === 'prazdny' || (r.stav === 'budouci' && !r.zapsano);
      const pravo = ted ? '🔖 probíhá' : r.stav === 'budouci' ? (r.zapsano ? 'rozepsaný' : 'prázdný list') : !r.ziv ? (r.zapsano ? 'jen zápisky' : 'prázdný list') : `${r.saldo >= 0 ? 'zbylo' : 'chybělo'} ${_knKc(Math.abs(r.saldo))}`;
      return `<button type="button" class="kn-ob${ted ? ' ted' : ''}" onclick="knihaNaMesic(${y},${r.m},0)" style="${prazdny ? 'color:var(--kp-tlum)' : ''}"><span style="font-size:.72rem;color:var(--kp-tlum)">${r.m + 1}</span><span class="kn-ruka" style="color:inherit;${ted ? 'font-weight:700' : ''}">${CZ_M[r.m]}</span><span style="font-size:.8rem;font-weight:700;white-space:nowrap">${pravo}</span></button>`;
    }).join('')}
    <span class="kn-stitek">Na konci knihy</span>
    <button type="button" class="kn-ob" onclick="knihaOhlednuti(${y})"><span></span><span class="kn-ruka" style="color:inherit">Roční ohlédnutí ${y}</span><span style="font-size:.76rem;color:var(--kp-tlum)">otevřít</span></button>
    <span class="kn-stitek">Stránky mimo měsíce</span>
    <button type="button" class="kn-ob" onclick="knihaOknoZavri();knihaNaList(KNIHA_LISTY.findIndex(l=>l.id==='ukoly'))"><span></span><span class="kn-ruka" style="color:inherit">Úkolníček</span><span style="font-size:.76rem;color:var(--kp-tlum)">${otevrene} otevřených</span></button>
    <button type="button" class="kn-ob" onclick="knihaOknoZavri();knihaNaList(KNIHA_LISTY.findIndex(l=>l.id==='dluhy'))"><span></span><span class="kn-ruka" style="color:inherit">Dlužníček</span><span style="font-size:.76rem;color:var(--kp-tlum)">${knihaData().dluhy.filter(d => d && knihaDluhZbyva(d) > 0).length} otevřených</span></button>`);
}
function knihaHledani() {
  knihaOkno('hledani', `${_knZavrit}<div class="kn-h">Hledat v deníku</div>
    <label class="kn-pozn" for="knHledat">Prohledá předsevzetí, denní řádky, volné stránky, vyhodnocení, úkoly a dlužníček.</label>
    <input class="kn-pole kn-ram" id="knHledat" type="search" placeholder="hledané slovo" style="margin-top:8px;font-family:var(--kp-tisk);font-size:.9rem" oninput="knihaHledaniKresli(this.value)">
    <div id="knHledatVys" style="margin-top:10px"></div>`);
  const i = document.getElementById('knHledat'); if (i && i.focus) i.focus();
}
function knihaHledaniKresli(q) {
  const el = document.getElementById('knHledatVys'); if (!el) return;
  const v = knihaHledej(knihaData(), q), li = id => KNIHA_LISTY.findIndex(l => l.id === id);
  el.innerHTML = String(q || '').trim().length < 2 ? '' : !v.length ? '<div class="kn-pozn" style="font-style:italic">Nic jsem nenašel.</div>'
    : v.map(r => `<button type="button" class="kn-ob" style="grid-template-columns:1fr;gap:2px;padding:6px 4px" onclick="${r.ym ? `knihaNaMesic(${+r.ym.slice(0, 4)},${+r.ym.slice(5, 7) - 1},${li(r.list)})` : `knihaOknoZavri();knihaNaList(${li(r.list)})`}"><span style="font-size:.68rem;font-weight:700;color:var(--kp-tlum)">${r.ym ? _knMes(r.ym) + ' · ' : ''}${_knE(r.kde)}</span><span class="kn-ruka">${_knE(String(r.text).slice(0, 140))}</span></button>`).join('');
}
function knihaVzhled() {
  const cfg = knihaCfg();
  Object.keys(KNIHA_PISMA).forEach(knihaNactiPismo);
  const sk = cfg.skin, tm = KNIHA_SKINY[sk].tmavy;
  knihaOkno('vzhled', `${_knZavrit}<div class="kn-h">Vzhled knihy</div>
    <div class="kn-pozn">Platí pro celý Deník na všech tvých zařízeních.</div>
    <span class="kn-stitek">Papír a vazba</span>
    <div class="kn-vz">${Object.keys(KNIHA_SKINY).map(k => { const s = KNIHA_SKINY[k]; return `<button type="button" aria-pressed="${k === sk}" onclick="knihaNastav('skin','${k}')" style="background:${s.bg};color:${s.text};box-shadow:inset 0 0 0 5px ${/gradient/.test(s.obal) ? '#3a2a1b' : s.obal}">${s.nazev}</button>`; }).join('')}</div>
    <span class="kn-stitek">Písmo tvých zápisků</span>
    <div class="kn-vz">${Object.keys(KNIHA_PISMA).map(k => { const p = KNIHA_PISMA[k]; return `<button type="button" aria-pressed="${k === cfg.pismo}" onclick="knihaNastav('pismo','${k}')" style="background:var(--kp-pole);color:var(--kp-ink);font-family:${p.css};font-size:${(0.86 * p.vel).toFixed(2)}rem">Dnes jsem ušetřil<br><span style="font-family:var(--kp-tisk);font-size:.66rem;color:var(--kp-tlum)">${p.nazev}</span></button>`; }).join('')}</div>
    <span class="kn-stitek">Barva písma</span>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${Object.keys(KNIHA_INK).map(k => `<button type="button" aria-pressed="${k === cfg.ink}" aria-label="${KNIHA_INK[k].nazev}" title="${KNIHA_INK[k].nazev}" onclick="knihaNastav('ink','${k}')" style="width:46px;height:46px;border-radius:50%;cursor:pointer;background:${KNIHA_INK[k].b[tm ? 1 : 0]};border:3px solid ${k === cfg.ink ? '#4ade80' : 'transparent'};box-shadow:0 0 0 1px var(--kp-linka)"></button>`).join('')}</div>
    <div class="kn-pozn" style="margin-top:6px">Vybráno: ${KNIHA_INK[cfg.ink].nazev.toLowerCase()}. Čísla, která doplňuje aplikace, zůstávají tiskacím písmem.</div>
    <span class="kn-stitek">Diktování</span>
    <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;font-size:.84rem"><span><b>Mikrofon u polí pro psaní</b><br><span class="kn-pozn">${knihaMicUmi() ? 'Řeč rozpoznává prohlížeč, potřebuje internet.' : 'Tento prohlížeč diktování neumí – použij mikrofon na klávesnici.'}</span></span><input type="checkbox" ${cfg.mic ? 'checked' : ''} ${knihaMicUmi() ? '' : 'disabled'} onchange="knihaNastav('mic',this.checked)" style="width:24px;height:24px;accent-color:var(--kp-text);flex:none"></label>
    <span class="kn-stitek">Zámek deníku</span>
    <div class="kn-pozn" style="margin-bottom:6px">Před otevřením Deníku se zeptá na PIN. Je to clona před zvědavýma očima, ne šifrování.</div>
    <div class="kn-volba" style="grid-template-columns:1fr">
      <label class="${cfg.zamek === 'ne' ? 'vyb' : ''}"><input type="radio" name="knZamek" ${cfg.zamek === 'ne' ? 'checked' : ''} onclick="knihaZamekNastav('ne')" style="margin:0">bez zámku</label>
      <label class="${cfg.zamek === 'app' ? 'vyb' : ''}"><input type="radio" name="knZamek" ${cfg.zamek === 'app' ? 'checked' : ''} onclick="knihaZamekNastav('app')" style="margin:0">stejný PIN jako při vstupu do aplikace</label>
      <label class="${cfg.zamek === 'vlastni' ? 'vyb' : ''}"><input type="radio" name="knZamek" ${cfg.zamek === 'vlastni' ? 'checked' : ''} onclick="knihaZamekNastav('vlastni')" style="margin:0">vlastní PIN jen pro Deník</label>
    </div>
    <button type="button" class="kn-btn plny" style="width:100%;margin-top:12px" onclick="knihaOknoZavri()">Hotovo</button>`);
}

if (typeof window !== 'undefined') Object.assign(window, { knihaOtevri, knihaZavri, knihaPriOdchodu, knihaNaObsah, knihaPinKlik, knihaPinVstup, KNIHA_LISTY, KNIHA_SKINY, KNIHA_PISMA, KNIHA_INK, knihaRender, knihaTeplomerStav, knihaRocniOhlednuti, knihaOhlednuti, knihaTydenVyber, knihaDenNaTyden, knihaTisk, knihaOdemkni, knihaZamekNastav, knihaTeplomer, knihaTeplomerUloz, knihaVyzva, knihaTerminText, knihaDnyBezUtraty, knihaRazitka, knihaObalky, knihaTydnyMesice, knihaListuj, knihaNaList, knihaNaMesic, knihaZalozka, knihaObsah, knihaHledani, knihaHledaniKresli, knihaVzhled, knihaNastav, knihaOknoZavri, knihaMic, knihaZapis, knihaZapisDen, knihaSplneno, knihaUkolPridej, knihaUkolPrepni, knihaUkolSmaz, knihaDluhPridej, knihaSplatka, knihaSplatkaSmaz, knihaDluhSmaz, knihaUkolyMesice, knihaDluhZbyva, knihaDluhSplaceno, knihaHledej, knihaDalsiList, knihaObsahRoku, knihaCfgZ, knihaDataZ, knihaYm });

// ══════════════════════════════════════════════════════════════════════
//  v12.56 · 2. část knihy: Vybarvování, Obálky a účtenky, tisk, zámek, termín úkolu
// ══════════════════════════════════════════════════════════════════════
//  Termín úkolu → { text, po } (po = otevřený úkol po termínu)
function knihaTerminText(u, dnesIso) {
  if (!u || !u.termin) return { text: '', po: false };
  const t = `do ${+u.termin.slice(8, 10)}. ${+u.termin.slice(5, 7)}.`;
  const po = !u.hotovo && u.termin < dnesIso;
  return { text: po ? t + ' · po termínu' : t, po };
}
//  Dny měsíce: stav 'bez' (žádný výdaj) | 'utrata' | 'pak' (ještě nenastal); utr = útrata dne
function knihaDnyBezUtraty(D, m, y, now) {
  const dnes = now || new Date(), dni = new Date(y, m + 1, 0).getDate();
  const jeTed = dnes.getFullYear() === y && dnes.getMonth() === m, budouci = y > dnes.getFullYear() || (y === dnes.getFullYear() && m > dnes.getMonth());
  const doDne = jeTed ? dnes.getDate() : (budouci ? 0 : dni), utr = Array(dni + 1).fill(0), ma = Array(dni + 1).fill(false);
  (getTx(m, y, D) || []).forEach(t => {
    if (!t || t.type !== 'expense' || t.isBalancing || t.splitParent || (typeof isTransferTx === 'function' && isTransferTx(t))) return;
    const d = new Date(t.date).getDate(); if (d >= 1 && d <= dni) { utr[d] += txCZK(t, D); ma[d] = true; }
  });
  const dny = []; let bez = 0, rada = 0, nejRada = 0;
  for (let d = 1; d <= dni; d++) {
    const stav = d > doDne ? 'pak' : (ma[d] ? 'utrata' : 'bez');
    if (stav === 'bez') { bez++; rada++; nejRada = Math.max(nejRada, rada); } else if (stav === 'utrata') rada = 0;
    dny.push({ d, stav, utr: utr[d], dnes: jeTed && d === dnes.getDate() });
  }
  return { dny, bez, prozito: doDne, nejRada, prvniDen: (new Date(y, m, 1).getDay() + 6) % 7 };
}
//  Týdny měsíce (po–ne): útrata a dny bez útraty
function knihaTydnyMesice(X, m, y) {
  const out = []; let cur = null;
  X.dny.forEach(x => {
    const wd = (new Date(y, m, x.d).getDay() + 6) % 7;
    if (!cur || wd === 0) { cur = { od: x.d, do: x.d, utr: 0, bez: 0, zije: false }; out.push(cur); }
    cur.do = x.d; if (x.stav !== 'pak') { cur.zije = true; cur.utr += x.utr; if (x.stav === 'bez') cur.bez++; }
  });
  return out;
}
//  Razítka, která vznikají sama: [{ nazev, ma, pozn }]. Kreslí je razitka.js (v13.30), vzhled podle názvu v RAZ_MESIC.
function knihaRazitka(o) {
  return [
    { nazev: 'V plusu', ma: o.uzavreny && o.saldo > 0, pozn: o.uzavreny ? '' : 'až měsíc skončí' },
    { nazev: '5 dní bez útraty', ma: o.bez >= 5, pozn: o.bez >= 5 ? '' : `zatím ${o.bez}` },
    { nazev: '3 dny bez útraty v řadě', ma: o.nejRada >= 3, pozn: o.nejRada >= 3 ? '' : `nejdelší řada ${o.nejRada}` },
    { nazev: 'Předsevzetí splněno', ma: o.splneno === 'ano', pozn: o.splneno === 'ano' ? '' : 'označíš na listu Vyhodnocení' },
    { nazev: 'Úkoly hotové', ma: o.ukolu > 0 && o.otevrenych === 0, pozn: o.ukolu ? (o.otevrenych ? `zbývá ${o.otevrenych}` : '') : 'žádný úkol' },
    { nazev: 'Zápis každý den', ma: o.prozito >= 7 && o.zapsanychDni >= o.prozito, pozn: `${o.zapsanychDni} z ${o.prozito} dní` },
  ];
}
//  Obálky = kategorie s limitem: [{ nazev, limit, utraceno, zbyva }]
function knihaObalky(D, m, y) {
  const base = typeof computeBaseIncome === 'function' ? computeBaseIncome(D, m, y) : 0, utr = {};
  (getTx(m, y, D) || []).forEach(t => {
    if (!t || t.type !== 'expense' || t.isBalancing || t.splitParent || (typeof isTransferTx === 'function' && isTransferTx(t))) return;
    const c = t.catId || t.category || ''; utr[c] = (utr[c] || 0) + txCZK(t, D);
  });
  return (D.categories || []).filter(c => c && c.type !== 'income' && c.type !== 'transfer' && !c.archived)
    .map(c => ({ c, limit: typeof catLimitVydaju === 'function' ? catLimitVydaju(c, base) : 0 })).filter(x => x.limit > 0)
    .map(x => ({ nazev: x.c.name, ikona: x.c.icon || '', limit: Math.round(x.limit), utraceno: Math.round(utr[x.c.id] || 0), zbyva: Math.round(x.limit - (utr[x.c.id] || 0)) }))
    .sort((a, b) => a.zbyva - b.zbyva);
}
function knihaTeplomerUloz(hned) {
  if (knihaJenCteni()) return;
  const g = id => ((document.getElementById(id) || {}).value || '').trim();
  const cil = parseFloat(g('knTepCil').replace(/\s/g, '').replace(',', '.')), K = knihaData();
  K.teplomer = Object.assign({ hotovo: 0 }, K.teplomer || {}, { nazev: g('knTepNazev').slice(0, 60), cil: cil > 0 ? Math.round(cil) : 0, zdroj: /^[wa]:/.test(g('knTepZdroj')) ? g('knTepZdroj') : '' });
  //  Překreslit až ve chvíli, kdy uživatel opustí pole teploměru – jinak by mu přechod z názvu na cíl zavřel klávesnici.
  knihaUloz(true);
  setTimeout(() => { const a = document.activeElement, id = a && a.id; if ((hned || (id !== 'knTepNazev' && id !== 'knTepCil')) && typeof renderDenik === 'function') renderDenik(); }, 0);
}
function knihaTeplomer(i) {
  if (knihaJenCteni()) return;
  const K = knihaData(); K.teplomer = Object.assign({ nazev: '', cil: 0, hotovo: 0 }, K.teplomer || {});
  K.teplomer.hotovo = (K.teplomer.hotovo === i + 1) ? i : i + 1;      // klepnutí na poslední vybarvený dílek ho vymaže
  knihaUloz();
}
function knihaVyzva(rok, tyden) {
  if (knihaJenCteni()) return;
  const K = knihaData(); if (!K.vyzva || typeof K.vyzva !== 'object') K.vyzva = {};
  if (!K.vyzva[rok]) K.vyzva[rok] = {};
  if (K.vyzva[rok][tyden]) delete K.vyzva[rok][tyden]; else K.vyzva[rok][tyden] = 1;
  knihaUloz();
}
function knihaListBarvy(D, m, y) {
  const ym = knihaYm(y, m), K = knihaData(), M = knihaMesic(ym), ro = knihaJenCteni();
  const X = knihaDnyBezUtraty(D, m, y), T = knihaTydnyMesice(X, m, y);
  const txs = getTx(m, y, D) || [], saldo = Math.round(incSum(txs, D) - expSum(txs, D));
  const dnes = new Date(), dnesYm = knihaIso(dnes).slice(0, 7);
  const uk = knihaUkolyMesice(K.ukoly, ym, dnesYm);
  const tep = Object.assign({ nazev: '', cil: 0, hotovo: 0, zdroj: '' }, K.teplomer || {}), vy = (K.vyzva || {})[y] || {};
  const tz = knihaTeplomerStav(tep, D), auto = tz.auto;
  tep.hotovo = tz.hotovo;
  const splnenoTydnu = Object.keys(vy).length, odlozeno = Object.keys(vy).reduce((a, w) => a + (+w) * 10, 0);
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><div class="kn-h">Dny bez útraty</div><b style="font-size:.86rem;white-space:nowrap">${X.bez} z ${X.prozito}</b></div>
      <div class="kn-kal" style="margin-top:8px">${['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'].map(d => `<span style="font-size:.68rem;color:var(--kp-tlum)">${d}</span>`).join('')}${'<span></span>'.repeat(X.prvniDen)}${X.dny.map(x => `<span class="b ${x.stav === 'bez' ? 'bez' : x.stav === 'pak' ? 'pak' : ''}${x.dnes ? ' dnes' : ''}" title="${x.stav === 'utrata' ? 'útrata ' + _knKc(x.utr) : x.stav === 'bez' ? 'bez útraty' : ''}">${x.d}${x.stav === 'bez' ? ' ✓' : ''}</span>`).join('')}</div>
      <div class="kn-pozn" style="margin-top:8px">Vybarvený den s fajfkou = žádný výdaj. Vybarvuje se sám z transakcí. Červený rámeček je dnešek.</div>
      <span class="kn-stitek">Týdny měsíce</span>
      ${T.map(t => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:.82rem;border-bottom:1px solid var(--kp-linka);min-height:34px;align-items:center"><span>${t.od === t.do ? '' : t.od + '.–'}${t.do}. ${m + 1}.</span><span style="color:var(--kp-tlum)">${t.zije ? `${t.bez} ${t.bez === 1 ? 'den' : (t.bez >= 2 && t.bez <= 4 ? 'dny' : 'dní')} bez útraty` : ''}</span><b>${t.zije ? _knKc(t.utr) : '–'}</b></div>`).join('')}
    </div>
    ${typeof razitkaListHTML === 'function' ? razitkaListHTML(D, m, y) : ''}
    <div class="kn-papir">
      <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Spořicí teploměr</div>
      <div class="kn-pozn">${auto ? `Vybarvuje se sám podle zůstatku: <b>${_knE(tz.nazevZdroje)}</b> má ${_knKc(tz.hodnota)}.` : 'Napiš si cíl a vybarvuj dílky sám, jak spoříš. Klepnutím na dílek ho vybarvíš, klepnutím na poslední vybarvený ho vrátíš.'}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
        <div><label class="kn-pozn" for="knTepNazev">Na co spořím</label><input class="kn-pole kn-ram" id="knTepNazev" type="text" maxlength="60" value="${_knE(tep.nazev)}" placeholder="např. rezerva" ${ro ? 'disabled' : ''} onchange="knihaTeplomerUloz()"></div>
        <div><label class="kn-pozn" for="knTepCil">Cíl (Kč)</label><input class="kn-pole kn-ram" id="knTepCil" type="text" inputmode="decimal" value="${tep.cil || ''}" placeholder="60 000" style="font-family:var(--kp-tisk);font-size:.9rem" ${ro ? 'disabled' : ''} onchange="knihaTeplomerUloz()"></div>
      </div>
      <label class="kn-pozn" for="knTepZdroj" style="display:block;margin-top:8px">Vybarvovat</label>
      <select class="kn-pole kn-ram" id="knTepZdroj" style="font-family:var(--kp-tisk);font-size:.84rem" ${ro ? 'disabled' : ''} onchange="knihaTeplomerUloz(1)">
        <option value="">ručně – klepnutím na dílek</option>
        ${(D.wallets || []).filter(w => w && w.id).map(w => `<option value="w:${_knE(w.id)}" ${tep.zdroj === 'w:' + w.id ? 'selected' : ''}>podle peněženky: ${_knE(w.name || w.id)}</option>`).join('')}
        ${(D.assets || []).filter(a => a && a.id).map(a => `<option value="a:${_knE(a.id)}" ${tep.zdroj === 'a:' + a.id ? 'selected' : ''}>podle aktiva: ${_knE(a.name || a.id)}</option>`).join('')}
      </select>
      ${tep.zdroj && !auto ? `<div class="kn-pozn" style="color:#a3231c;font-weight:700;margin-top:4px">${tz.duvod}</div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin-top:10px">${Array.from({ length: 10 }, (_, i) => `<button type="button" class="kn-dil${i < tep.hotovo ? ' pl' : ''}" aria-label="Dílek ${i + 1} z 10${i < tep.hotovo ? ', vybarvený' : ''}" ${ro || auto ? 'disabled' : ''} onclick="knihaTeplomer(${i})"></button>`).join('')}</div>
      <div class="kn-pozn" style="margin-top:6px">Vybarveno ${tep.hotovo} z 10${tep.cil ? ` · jeden dílek je ${_knKc(tep.cil / 10)}${auto ? ` · do cíle zbývá ${_knKc(Math.max(0, tep.cil - tz.hodnota))}` : ` · našetřeno asi ${_knKc(tep.cil / 10 * tep.hotovo)}`}` : ''}</div>
    </div>
    <div class="kn-papir">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Výzva 52 týdnů · ${y}</div><b style="font-size:.82rem;white-space:nowrap">${splnenoTydnu} z 52</b></div>
      <div class="kn-pozn">V týdnu číslo N odlož N × 10 Kč (1. týden 10 Kč, 52. týden 520 Kč, za rok 13 780 Kč). Splněný týden si vybarvi.</div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px">${Array.from({ length: 52 }, (_, i) => `<button type="button" class="kn-tyd${vy[i + 1] ? ' pl' : ''}" aria-label="Týden ${i + 1}, ${(i + 1) * 10} Kč${vy[i + 1] ? ', splněno' : ''}" ${ro ? 'disabled' : ''} onclick="knihaVyzva(${y},${i + 1})">${i + 1}</button>`).join('')}</div>
      <div class="kn-pozn" style="margin-top:6px">Odloženo ${_knKc(odlozeno)} z 13 780 Kč. Výzva je jen v Deníku – peníze si odlož sám.</div>
    </div>
  </div>`;
}
function knihaListObalky(D, m, y) {
  const ym = knihaYm(y, m), O = knihaObalky(D, m, y);
  const uct = (D.receipts || []).filter(r => r && String(r.date || '').slice(0, 7) === ym).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const soucet = r => (r.total != null && isFinite(+r.total)) ? +r.total : (r.items || []).reduce((a, it) => a + (typeof lineAmt === 'function' && it ? lineAmt(it) : (it && it.lineTotal != null ? +it.lineTotal : ((it && +it.price) || 0) * ((it && +it.qty) || 1))), 0);
  const kc2 = v => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' Kč';
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div class="kn-h">Obálky</div>
      <div class="kn-pozn">Jedna obálka na kategorii s limitem. Číslo říká, kolik v ní v měsíci ${CZ_M[m].toLowerCase()} zbývá.</div>
      ${O.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">${O.map(o => `<div class="kn-obalka${o.zbyva < 0 ? ' pres' : ''}">
        <svg aria-hidden="true" width="100%" height="26" viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M0 0L50 24L100 0" fill="none" stroke="${o.zbyva < 0 ? '#a3231c' : 'currentColor'}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>
        <div class="kn-ruka" style="font-weight:700;color:var(--kp-text)">${_knE(o.nazev)}</div>
        <div style="font-size:1.05rem;font-weight:800;color:${o.zbyva < 0 ? '#a3231c' : 'var(--kp-text)'}">${o.zbyva < 0 ? '−' : ''}${_knKc(Math.abs(o.zbyva))}</div>
        <div class="kn-pozn">${o.zbyva < 0 ? 'přes limit' : 'zbývá'} z ${_knKc(o.limit)}${o.utraceno === 0 ? ' · netknutá' : ''}</div></div>`).join('')}</div>`
        : `<div class="kn-pozn" style="font-style:italic;padding:10px 0">Žádná kategorie nemá limit. Nastavíš ho v Kategoriích (limit v % příjmu nebo v Kč) a obálka se tu objeví.</div>`}
      <button type="button" class="kn-btn maly" style="margin-top:10px" onclick="showPage('kategorie')">Nastavit limity kategorií</button>
    </div>
    <div class="kn-papir">
      <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Vlepené účtenky</div>
      <div class="kn-pozn">Naskenované účtenky měsíce, přilepené podle data.</div>
      ${uct.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px">${uct.map((r, i) => `<button type="button" class="kn-uct" style="transform:rotate(${i % 2 ? 1.5 : -1.5}deg)" onclick="showPage('uctenky')">
        <div style="font-size:.8rem;font-weight:700">${_knE(r.store || 'Účtenka')}</div>
        <div style="font-size:.68rem;color:#4a4d57">${+String(r.date).slice(8, 10)}. ${+String(r.date).slice(5, 7)}. · ${(r.items || []).length} ${(r.items || []).length === 1 ? 'položka' : ((r.items || []).length >= 2 && (r.items || []).length <= 4 ? 'položky' : 'položek')}</div>
        <div style="font-size:.9rem;font-weight:800;border-top:1px dashed #8b8f9a;margin-top:6px;padding-top:5px">${kc2(soucet(r))}</div></button>`).join('')}</div>`
        : `<div class="kn-pozn" style="font-style:italic;padding:10px 0">V tomto měsíci žádná naskenovaná účtenka.</div>`}
    </div>
  </div>`;
}

// ── tisk (A5) ────────────────────────────────────────────────────────
function knihaTiskMesicHTML(D, m, y, prazdna) {
  const ym = knihaYm(y, m), K = knihaData(), M = prazdna ? {} : knihaMesic(ym), dni = new Date(y, m + 1, 0).getDate();
  const X = knihaDnyBezUtraty(D, m, y), txs = getTx(m, y, D) || [], inc = Math.round(incSum(txs, D)), exp = Math.round(expSum(txs, D));
  const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'], e = _knE;
  const uk = prazdna ? [] : knihaUkolyMesice(K.ukoly, ym, knihaIso(new Date()).slice(0, 7));
  const linky = n => Array.from({ length: n }, () => '<div class="r"></div>').join('');
  return `<div class="str"><h1>${CZ_M[m]} ${y}</h1>
    <h2>Předsevzetí</h2>${M.predsevzeti ? `<div>${e(M.predsevzeti)}</div>` : linky(1)}
    <h2>Čísla měsíce</h2>${prazdna ? '<div class="r"><span>Příjmy</span><span></span></div><div class="r"><span>Výdaje</span><span></span></div><div class="r"><span>Zbylo</span><span></span></div>'
      : `<div class="r"><span>Příjmy</span><b>${_knKc(inc)}</b></div><div class="r"><span>Výdaje</span><b>${_knKc(exp)}</b></div><div class="r"><span>${inc - exp >= 0 ? 'Zbylo' : 'Chybělo'}</span><b>${_knKc(Math.abs(inc - exp))}</b></div>`}
    <h2>Úkolníček</h2>${uk.length ? uk.map(x => `<div class="r"><span>${x.stav === 'hotovo' ? '☑' : '☐'} ${e(x.u.text)}${x.u.termin ? ` (do ${+x.u.termin.slice(8, 10)}. ${+x.u.termin.slice(5, 7)}.)` : ''}</span></div>`).join('') : Array.from({ length: 5 }, () => '<div class="r"><span>☐</span></div>').join('')}
    </div><div class="str"><h2 style="margin-top:0">${CZ_M[m]} ${y} · den po dni</h2>
    ${Array.from({ length: dni }, (_, i) => { const d = i + 1, x = X.dny[i]; return `<div class="r"><span><b>${d}. ${DNY[new Date(y, m, d).getDay()]}</b> ${e((M.dny || {})[String(d)] || '')}</span><span>${prazdna || x.stav === 'pak' ? '' : (x.stav === 'bez' ? 'bez útraty' : _knKc(x.utr))}</span></div>`; }).join('')}
    </div><div class="str"><h2 style="margin-top:0">${CZ_M[m]} ${y} · vyhodnocení</h2>
    <div class="r"><span>Předsevzetí splněno:</span><span>${M.splneno === 'ano' ? 'ano' : M.splneno === 'napul' ? 'napůl' : M.splneno === 'ne' ? 'ne' : 'ano · napůl · ne'}</span></div>
    <h2>Co se povedlo</h2>${M.povedlo ? `<div>${e(M.povedlo)}</div>` : linky(3)}
    <h2>Co příště jinak</h2>${M.jinak ? `<div>${e(M.jinak)}</div>` : linky(3)}
    <h2>Volná stránka</h2>${M.volna ? `<div style="white-space:pre-wrap">${e(M.volna)}</div>` : linky(8)}</div>`;
}
function knihaTisk(druh) {
  if (typeof document === 'undefined') return;
  knihaStyl();
  const D = getData(), m = S.curMonth, y = S.curYear;
  let h = '';
  if (druh === 'rok') { const R = knihaObsahRoku(D, y, new Date(), knihaData()); h = `<div class="str"><h1>Finanční deník ${y}</h1>${R.map(r => `<div class="r"><span>${CZ_M[r.m]}</span><span>${r.ziv ? `${r.saldo >= 0 ? 'zbylo' : 'chybělo'} ${_knKc(Math.abs(r.saldo))}` : ''}</span></div>`).join('')}</div>` + R.filter(r => r.ziv || r.zapsano).map(r => knihaTiskMesicHTML(D, r.m, y, false)).join(''); }
  else h = knihaTiskMesicHTML(D, m, y, druh === 'sablona');
  let t = document.getElementById('knihaTisk'); if (t) t.remove();
  t = document.createElement('div'); t.id = 'knihaTisk'; t.innerHTML = h; document.body.appendChild(t);
  const uklid = () => { const x = document.getElementById('knihaTisk'); if (x) x.remove(); window.removeEventListener('afterprint', uklid); };
  window.addEventListener('afterprint', uklid);
  setTimeout(() => { try { window.print(); } catch (e) { uklid(); } }, 60);
}

// ── zámek deníku (PIN) ───────────────────────────────────────────────
//  Stejný PIN jako při vstupu do aplikace (hash _pin ze settings.js), nebo vlastní jen pro Deník.
//  Je to clona, ne šifrování: data se dál načítají s účtem. Odemčení platí do zavření appky nebo do 🔒.
let _knihaOdemceno = false;
async function knihaHash(pin) {
  if (typeof _hashPin === 'function') return _hashPin(pin);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ff_pin_v1:' + String(pin)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function knihaZamekCil(cfg) {      // hash, proti kterému se PIN ověřuje; '' = není čím zamknout
  if (cfg.zamek === 'app') return (typeof _pin !== 'undefined' && _pin) ? _pin : '';
  if (cfg.zamek === 'vlastni') return cfg.zamekHash || '';
  return '';
}
function knihaZamceno() { const c = knihaCfg(); return c.zamek !== 'ne' && !!knihaZamekCil(c) && !_knihaOdemceno && !knihaJenCteni(); }
function knihaZamekHTML(cfg) {
  return `<div class="kniha" data-skin="${cfg.skin}" style="${knihaPromenne(cfg)}"><div class="kn-obal"><div class="kn-papir" style="text-align:center;padding:34px 18px">
    <div class="kn-h">Deník je zamčený</div>
    <label class="kn-pozn" for="knPin" style="display:block;margin:6px 0 12px">${cfg.zamek === 'app' ? 'Zadej PIN, kterým odemykáš aplikaci.' : 'Zadej PIN deníku.'}</label>
    <input class="kn-pole kn-ram" id="knPin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" style="max-width:200px;text-align:center;font-family:var(--kp-tisk);font-size:1.2rem;letter-spacing:.3em" onkeydown="if(event.key==='Enter')knihaOdemkni()">
    <div id="knPinChyba" style="font-size:.78rem;font-weight:700;color:#a3231c;min-height:22px;margin-top:6px"></div>
    <button type="button" class="kn-btn plny" onclick="knihaOdemkni()">Odemknout</button></div></div></div>`;
}
async function knihaOdemkni() {
  const el = document.getElementById('knPin'); if (!el) return;
  _knihaPin = String(el.value || _knihaPin || '').replace(/\D/g, '').slice(0, 12);
  await knihaPinZkus(true);   // v12.64: správný PIN otevře desky, špatný ukáže hlášku
}
async function knihaZamekNastav(druh) {
  if (knihaJenCteni()) return;
  if (!S.uiCfg) S.uiCfg = {};
  const c = Object.assign({}, S.uiCfg.kniha || {});
  if (druh === 'app') {
    if (!(typeof _pin !== 'undefined' && _pin)) { if (typeof showToast === 'function') showToast('Nejdřív si nastav PIN aplikace (Nastavení → PIN)'); knihaVzhled(); return; }
    c.zamek = 'app'; delete c.zamekHash;
  } else if (druh === 'vlastni') {
    const a = typeof prompt === 'function' ? prompt('Nový PIN deníku (4–12 číslic):') : null;
    if (!a || !/^\d{4,12}$/.test(a)) { if (a !== null && typeof showToast === 'function') showToast('PIN musí mít 4–12 číslic'); knihaVzhled(); return; }
    const b = prompt('PIN ještě jednou pro kontrolu:');
    if (a !== b) { if (typeof showToast === 'function') showToast('PINy se neshodují'); knihaVzhled(); return; }
    c.zamek = 'vlastni'; c.zamekHash = await knihaHash(a);
  } else { c.zamek = 'ne'; delete c.zamekHash; }
  S.uiCfg.kniha = c; _knihaOdemceno = true;
  if (typeof save === 'function') save();
  if (typeof renderDenik === 'function') renderDenik();
  knihaVzhled();
}

// ══════════════════════════════════════════════════════════════════════
//  v12.57 · 3. část knihy: teploměr podle peněženky / aktiva, týdenní list, roční ohlédnutí
// ══════════════════════════════════════════════════════════════════════
//  Teploměr: zdroj '' = ruční dílky; 'w:<id>' = zůstatek peněženky; 'a:<id>' = hodnota aktiva.
//  auto = má zdroj, zdroj existuje a je zadaný cíl → dílky = podíl hodnoty na cíli (0–10, dolů).
function knihaTeplomerStav(tep, D) {
  const rucne = { auto: false, hotovo: Math.max(0, Math.min(10, Math.round(Number(tep && tep.hotovo) || 0))), hodnota: 0, nazevZdroje: '', duvod: '' };
  const z = (tep && tep.zdroj) || ''; if (!z) return rucne;
  let hodnota = null, nazev = '';
  if (z.slice(0, 2) === 'w:') { const w = ((D && D.wallets) || []).find(x => x && x.id === z.slice(2)); if (w) { nazev = w.name || w.id; hodnota = typeof walletBalanceCZK === 'function' ? walletBalanceCZK(w.id, D) : (Number(w.balance) || 0); } }
  else if (z.slice(0, 2) === 'a:') { const a = ((D && D.assets) || []).find(x => x && x.id === z.slice(2)); if (a) { nazev = a.name || a.id; hodnota = Number(a.value) || 0; } }
  if (hodnota === null) return Object.assign(rucne, { duvod: 'Zvolená peněženka nebo aktivum už neexistuje – vybarvuje se ručně.' });
  if (!(tep.cil > 0)) return Object.assign(rucne, { duvod: 'Doplň cíl v Kč, ať je z čeho počítat dílky.', hodnota, nazevZdroje: nazev });
  return { auto: true, hotovo: Math.max(0, Math.min(10, Math.floor(hodnota / tep.cil * 10 + 1e-9))), hodnota: Math.round(hodnota), nazevZdroje: nazev, duvod: '' };
}

// ── týdenní list ─────────────────────────────────────────────────────
let _knihaTyden = null;   // { ym, i } – vybraný týden měsíce; null = týden s dneškem (jinak první)
function knihaDenNaTyden(d) {
  const y = S.curYear, m = S.curMonth, X = knihaDnyBezUtraty(getData(), m, y), T = knihaTydnyMesice(X, m, y);
  const i = Math.max(0, T.findIndex(t => d >= t.od && d <= t.do));
  _knihaTyden = { ym: knihaYm(y, m), i };
  knihaNaList(KNIHA_LISTY.findIndex(l => l.id === 'tyden'));
}
function knihaTydenVyber(i) { _knihaTyden = { ym: knihaYm(S.curYear, S.curMonth), i }; if (typeof renderDenik === 'function') renderDenik(); }
function knihaListTyden(D, m, y) {
  const ym = knihaYm(y, m), K = knihaData(), M = knihaMesic(ym), ro = knihaJenCteni();
  const X = knihaDnyBezUtraty(D, m, y), T = knihaTydnyMesice(X, m, y), dnes = new Date(), dnesIso = knihaIso(dnes);
  let i = (_knihaTyden && _knihaTyden.ym === ym) ? _knihaTyden.i : T.findIndex(t => X.dny.slice(t.od - 1, t.do).some(x => x.dnes));
  if (i < 0 || i >= T.length) i = 0;
  const t = T[i], DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
  const iso = d => `${ym}-${String(d).padStart(2, '0')}`;
  const otevrene = K.ukoly.filter(u => u && u.text && !u.hotovo && u.od <= ym);
  const sTerminem = otevrene.filter(u => u.termin && u.termin >= iso(t.od) && u.termin <= iso(t.do));
  const ostatni = otevrene.filter(u => !sTerminem.includes(u)).sort((a, b) => (a.termin || '9') < (b.termin || '9') ? -1 : 1).slice(0, Math.max(0, 3 - sTerminem.length));
  const ukoly = sTerminem.concat(ostatni);
  const radky = X.dny.slice(t.od - 1, t.do).map(x => {
    const pid = 'knTDen_' + x.d, lze = x.stav !== 'pak';
    return `<div class="kn-den${x.dnes ? ' dnes' : ''}"><label class="d" for="${pid}">${x.d}. ${DNY[new Date(y, m, x.d).getDay()]}${x.dnes ? '<br><span style="font-weight:400">dnes</span>' : ''}</label>
      <input class="kn-pole" id="${pid}" type="text" maxlength="240" value="${_knE((M.dny || {})[String(x.d)] || '')}" placeholder="${lze ? '…' : 'ještě nenastal'}" ${ro || !lze ? 'disabled' : ''} onchange="knihaZapisDen('${ym}',${x.d},this.value)">
      <span style="display:flex;align-items:center;gap:6px">${x.dnes ? knihaMicBtn(pid, 'věta k dnešku') : ''}<span class="kc" style="color:${x.stav === 'utrata' ? 'var(--kp-text)' : 'var(--kp-tlum)'}">${x.stav === 'utrata' ? '−' + _knKc(x.utr) : x.stav === 'bez' ? 'bez útraty' : ''}</span></span></div>`;
  }).join('');
  return `<div class="kn-obal"><div class="kn-papir">
    <div class="kn-h">Týden ${t.od === t.do ? '' : t.od + '.–'}${t.do}. ${m + 1}.</div>
    <div class="kn-pozn">Týdny se počítají od pondělí do neděle uvnitř měsíce ${CZ_M[m].toLowerCase()}.</div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin:8px 0" data-noswipe="1">${T.map((w, k) => `<button type="button" class="kn-btn maly${k === i ? ' plny' : ''}" ${k === i ? 'aria-current="true"' : ''} onclick="knihaTydenVyber(${k})">${w.od === w.do ? '' : w.od + '.–'}${w.do}.</button>`).join('')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px">
      <div style="border:1px solid var(--kp-linka);border-radius:8px;padding:8px 10px;background:var(--kp-pole)"><div class="kn-pozn">Útrata týdne</div><b style="font-size:1.05rem">${t.zije ? _knKc(t.utr) : '–'}</b></div>
      <div style="border:1px solid var(--kp-linka);border-radius:8px;padding:8px 10px;background:var(--kp-pole)"><div class="kn-pozn">Dny bez útraty</div><b style="font-size:1.05rem">${t.zije ? t.bez : '–'}</b></div>
    </div>
    <span class="kn-stitek">Den po dni</span>${radky}
    <span class="kn-stitek">Úkoly na tento týden</span>
    ${ukoly.length ? ukoly.map(u => { const tt = knihaTerminText(u, dnesIso); return `<div class="kn-ukol" style="grid-template-columns:40px 1fr"><input type="checkbox" id="knTU_${u.id}" ${ro ? 'disabled' : ''} onchange="knihaUkolPrepni('${u.id}','${ym}')"><label for="knTU_${u.id}"><span class="kn-ruka" style="display:block">${_knE(u.text)}</span>${tt.text ? `<span style="font-size:.68rem;font-weight:800;color:${tt.po ? '#a3231c' : 'var(--kp-text)'}">${tt.text}</span>` : ''}</label></div>`; }).join('')
      : '<div class="kn-pozn" style="font-style:italic;padding:6px 0">Žádný otevřený úkol. Přidáš ho na listu Úkolníček.</div>'}
    <div class="kn-pozn" style="margin-top:8px">Nahoře úkoly s termínem v tomto týdnu, pod nimi nejvýš tři další otevřené.</div>
  </div></div>`;
}

// ── roční ohlédnutí ──────────────────────────────────────────────────
function knihaRocniOhlednuti(D, y, now, K) {
  const dnes = now || new Date(), R = knihaObsahRoku(D, y, dnes, K);
  const hotove = R.filter(r => r.stav === 'hotovo' && r.ziv);           // dokončené měsíce s transakcemi
  let prijmy = 0, vydaje = 0, dniBez = 0, dniProzitych = 0, zapsanychDni = 0;
  const pred = { ano: 0, napul: 0, ne: 0, napsanych: 0 };
  R.forEach(r => {
    const M = ((K && K.mesice) || {})[knihaYm(y, r.m)] || {};
    if (M.predsevzeti) { pred.napsanych++; if (pred[M.splneno] !== undefined) pred[M.splneno]++; }
    zapsanychDni += Object.keys(M.dny || {}).length;
    if (r.stav === 'budouci' || !r.ziv) return;
    const txs = getTx(r.m, y, D) || []; prijmy += incSum(txs, D); vydaje += expSum(txs, D);
    const X = knihaDnyBezUtraty(D, r.m, y, dnes); dniBez += X.bez; dniProzitych += X.prozito;
  });
  const nej = hotove.slice().sort((a, b) => b.saldo - a.saldo)[0] || null, nejh = hotove.slice().sort((a, b) => a.saldo - b.saldo)[0] || null;
  const ukolyHotove = ((K && K.ukoly) || []).filter(u => u && u.hotovo && String(u.hotovo).slice(0, 4) === String(y)).length;
  return { rok: y, mesicu: hotove.length, vPlusu: hotove.filter(r => r.saldo > 0).length, nej, nejhorsi: (nej && nejh && nejh.m !== nej.m) ? nejh : null,
    prijmy: Math.round(prijmy), vydaje: Math.round(vydaje), saldo: Math.round(prijmy - vydaje), dniBez, dniProzitych, zapsanychDni, pred, ukolyHotove,
    tydnuVyzvy: Object.keys(((K && K.vyzva) || {})[y] || {}).length };
}
function knihaOhlednuti(rok) {
  const y = rok || S.curYear, O = knihaRocniOhlednuti(getData(), y, new Date(), knihaData());
  const r = (a, b) => `<div style="display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--kp-linka);min-height:40px;align-items:center;font-size:.86rem"><span>${a}</span><b style="text-align:right">${b}</b></div>`;
  knihaOkno('ohlednuti', `${_knZavrit}<span class="kn-stitek" style="margin-top:0">Na konci knihy</span>
    <div class="kn-h">Ohlédnutí za rokem ${y}</div>
    ${!O.mesicu && !O.zapsanychDni && !O.pred.napsanych ? `<div class="kn-pozn" style="font-style:italic;padding:10px 0">Za rok ${y} zatím není co shrnout – není tu žádný dokončený měsíc ani zápisek.</div>` : `
    <div class="kn-pozn" style="margin-bottom:6px">${y === new Date().getFullYear() ? 'Rok ještě běží – čísla jsou průběžná, bez rozběhnutého měsíce u nejlepšího a nejhoršího.' : 'Uzavřený rok.'}</div>
    <span class="kn-stitek">Peníze</span>
    ${r('Příjmy', _knKc(O.prijmy))}${r('Výdaje', _knKc(O.vydaje))}${r(O.saldo >= 0 ? 'Zbylo' : 'Chybělo', _knKc(Math.abs(O.saldo)))}
    ${r('Měsíců v plusu', `${O.vPlusu} z ${O.mesicu}`)}
    ${O.nej ? r('Nejlepší měsíc', `${CZ_M[O.nej.m]} · ${O.nej.saldo >= 0 ? 'zbylo' : 'chybělo'} ${_knKc(Math.abs(O.nej.saldo))}`) : ''}
    ${O.nejhorsi ? r('Nejtěžší měsíc', `${CZ_M[O.nejhorsi.m]} · ${O.nejhorsi.saldo >= 0 ? 'zbylo' : 'chybělo'} ${_knKc(Math.abs(O.nejhorsi.saldo))}`) : ''}
    <span class="kn-stitek">Návyky</span>
    ${r('Dny bez útraty', `${O.dniBez} z ${O.dniProzitych}`)}
    ${r('Předsevzetí', O.pred.napsanych ? `${O.pred.ano} splněno · ${O.pred.napul} napůl · ${O.pred.ne} ne (z ${O.pred.napsanych})` : 'žádné napsané')}
    ${r('Hotové úkoly', O.ukolyHotove)}${r('Dny se zápiskem', O.zapsanychDni)}${r('Výzva 52 týdnů', `${O.tydnuVyzvy} z 52`)}`}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px"><button type="button" class="kn-btn" onclick="knihaObsah(${y})">Zpět na obsah</button><button type="button" class="kn-btn plny" onclick="knihaOknoZavri()">Hotovo</button></div>`);
}
