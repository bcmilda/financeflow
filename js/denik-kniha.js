// FinanceFlow · v12.55 · denik-kniha.js · 2026-11-17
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

const KNIHA_LISTY = [
  { id: 'mesic',  nazev: 'Měsíc' },
  { id: 'cisla',  nazev: 'Čísla' },
  { id: 'ukoly',  nazev: 'Úkolníček' },
  { id: 'dluhy',  nazev: 'Dlužníček' },
  { id: 'konec',  nazev: 'Vyhodnocení' },
  { id: 'kronika', nazev: 'Kronika' },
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
  bezne:   { nazev: 'Běžné (jako appka)',   css: "'Instrument Sans',system-ui,sans-serif", g: '', vel: 1 },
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
  return { skin: KNIHA_SKINY[c.skin] ? c.skin : 'starobyla', pismo: KNIHA_PISMA[c.pismo] ? c.pismo : 'caveat', ink: KNIHA_INK[c.ink] ? c.ink : 'modra', mic: c.mic !== false };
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
.kn-telo{transform-origin:left center;touch-action:pan-y pinch-zoom}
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
.kn-x{width:40px;height:40px;border:none;background:transparent;color:var(--kp-tlum);font-size:1.1rem;cursor:pointer}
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
  r.onerror = ev => { if (typeof showToast === 'function') showToast(ev.error === 'not-allowed' ? '🎤 Povol appce mikrofon v nastavení prohlížeče' : ev.error === 'network' ? '🎤 Diktování potřebuje internet' : '🎤 Nerozuměl jsem, zkus to znovu'); };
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
  knihaData().ukoly.push({ id: (typeof uid === 'function' ? uid() : 'u' + Date.now()), text: t, od: ym < dnesYm ? dnesYm : ym, hotovo: null });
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
  const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
  let radky = '';
  const KOLIK = 4, odDne = _knihaDnyVse ? 1 : Math.max(1, doDne - KOLIK + 1);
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
      <div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">Den po dni</div>
      <div class="kn-pozn" style="margin-bottom:6px">Jedna věta ke dni. Vpravo je, kolik jsi ten den utratil – doplní se z transakcí.</div>
      ${radky || `<div class="kn-pozn" style="font-style:italic">Dny se tu objeví, až měsíc začne.</div>`}
      ${doDne > KOLIK ? `<button type="button" class="kn-btn maly" style="margin-top:10px" onclick="knihaDnyPrepni()">${_knihaDnyVse ? 'Jen poslední 4 dny' : `Starší dny (${doDne - KOLIK})`}</button>` : ''}
    </div>
    ${_knihaCasti && _knihaCasti.mesic ? `<div style="margin-top:8px">${_knihaCasti.mesic}</div>` : ''}
  </div>`;
}
function knihaDnyPrepni() { _knihaDnyVse = !_knihaDnyVse; if (typeof renderDenik === 'function') renderDenik(); }
function knihaListUkoly(D, m, y) {
  const ym = knihaYm(y, m), K = knihaData(), M = knihaMesic(ym), ro = knihaJenCteni();
  const dnesYm = knihaIso(new Date()).slice(0, 7), minuly = ym < dnesYm;
  const uk = knihaUkolyMesice(K.ukoly, ym, dnesYm);
  const radek = x => {
    const u = x.u, hot = x.stav === 'hotovo';
    const pozn = hot ? `hotovo ${+String(u.hotovo).slice(8, 10)}. ${+String(u.hotovo).slice(5, 7)}.`
      : x.stav === 'preneseno' ? 'nesplněno – přepsalo se do dalšího měsíce'
      : x.kolikrat > 0 ? `přepsáno z ${KNIHA_MES_2P[+u.od.slice(5, 7) - 1]}${u.od.slice(0, 4) !== ym.slice(0, 4) ? ' ' + u.od.slice(0, 4) : ''}${knihaKolikrat(x.kolikrat)}` : 'nový úkol';
    return `<div class="kn-ukol"><input type="checkbox" id="knU_${u.id}" ${hot ? 'checked' : ''} ${ro || x.stav === 'preneseno' ? 'disabled' : ''} onchange="knihaUkolPrepni('${u.id}','${ym}')">
      <label for="knU_${u.id}"><span class="kn-ruka${hot ? ' hot' : ''}" style="display:block">${_knE(u.text)}</span><span style="font-size:.68rem;font-weight:700;color:var(--kp-tlum)">${pozn}</span></label>
      ${ro ? '<span></span>' : `<button type="button" class="kn-x" aria-label="Smazat úkol" onclick="knihaUkolSmaz('${u.id}')">×</button>`}</div>`;
  };
  return `<div class="kn-obal">
    <div class="kn-papir">
      <div class="kn-h">Úkolníček</div>
      <div class="kn-pozn">Co neodškrtneš, přepíše se samo do dalšího měsíce. Hotové úkoly zůstanou v měsíci, kdy se povedly.</div>
      <div style="margin-top:8px">${uk.length ? uk.map(radek).join('') : `<div class="kn-pozn" style="font-style:italic;padding:8px 0">${minuly ? 'V tomto měsíci žádné úkoly nebyly.' : 'Zatím žádný úkol.'}</div>`}</div>
      ${ro || minuly ? '' : `<label class="kn-stitek" for="knUkolNovy">Přidat úkol</label>
      <div class="kn-radek"><input class="kn-pole kn-ram" id="knUkolNovy" type="text" maxlength="200" placeholder="Co chceš zařídit…" onkeydown="if(event.key==='Enter'){event.preventDefault();knihaUkolPridej('${ym}')}">${knihaMicBtn('knUkolNovy', 'nový úkol')}<button type="button" class="kn-btn plny" onclick="knihaUkolPridej('${ym}')">Přidat</button></div>`}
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
    return `<div class="kn-dluh" style="${hot ? 'opacity:.75' : ''}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span><span class="kn-ruka" style="font-weight:700">${_knE(d.kdo)}</span> <span style="font-size:.68rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;border:1.5px solid currentColor;border-radius:5px;padding:1px 6px;color:var(--kp-tlum)">${d.smer === 'dluzi' ? 'dluží mně' : 'dlužím já'}</span></span>
        <span style="font-size:.9rem;font-weight:800;white-space:nowrap">${hot ? 'vyrovnáno ✓' : 'zbývá ' + _knKc(zb)}</span></div>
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
  </div></div>`;
}

// ── kniha ────────────────────────────────────────────────────────────
function knihaRender(el, casti, D, m, y) {
  knihaStyl();
  _knihaCasti = casti || {};
  const cfg = knihaCfg(); knihaNactiPismo(cfg.pismo);
  if (_knihaList < 0 || _knihaList >= KNIHA_LISTY.length) _knihaList = 0;
  const L = KNIHA_LISTY[_knihaList];
  const starobyla = h => `<div class="denik-book">${h}</div>`;
  let telo = '';
  if (L.id === 'mesic') telo = knihaListMesic(D, m, y);
  else if (L.id === 'cisla') telo = starobyla(_knihaCasti.cisla || '');
  else if (L.id === 'ukoly') telo = knihaListUkoly(D, m, y);
  else if (L.id === 'dluhy') telo = knihaListDluhy(D);
  else if (L.id === 'konec') telo = knihaListKonec(D, m, y);
  else telo = _knihaCasti.kronika || '';
  const dnes = new Date(), jeTed = dnes.getFullYear() === y && dnes.getMonth() === m;
  const dalsi = knihaDalsiList(_knihaList, 1, KNIHA_LISTY.length), pred = knihaDalsiList(_knihaList, -1, KNIHA_LISTY.length);
  const jm = (x, dir) => x.mesic ? CZ_M[(m + dir + 12) % 12] : KNIHA_LISTY[x.list].nazev;
  el.innerHTML = `<div class="kniha" data-skin="${cfg.skin}" style="${knihaPromenne(cfg)}">
    <div class="kn-lista">
      <span class="kn-mes">📖 ${CZ_M[m]} ${y}</span>
      <button type="button" class="kn-tl" onclick="knihaObsah()">📑 Obsah</button>
      ${jeTed ? '' : `<button type="button" class="kn-tl" onclick="knihaZalozka()" aria-label="Záložka – zpět na běžící měsíc">🔖 Dnes</button>`}
      <button type="button" class="kn-tl" onclick="knihaHledani()" aria-label="Hledat v zápiscích">🔍</button>
      <button type="button" class="kn-tl" onclick="knihaVzhled()" aria-label="Vzhled knihy">🎨</button>
    </div>
    <div class="kn-zalozky" role="tablist" data-noswipe="1">${KNIHA_LISTY.map((l, i) => `<button type="button" class="kn-zal" ${i === _knihaList ? 'aria-current="page"' : ''} onclick="knihaNaList(${i})">${l.nazev}</button>`).join('')}</div>
    <div class="kn-telo" id="knihaTelo">${telo}</div>
    <div class="kn-nav">
      <button type="button" class="kn-tl" onclick="knihaListuj(-1)">${KN_IKO.vlevo}${jm(pred, -1)}</button>
      <span class="st">list ${_knihaList + 1} z ${KNIHA_LISTY.length} · táhni prstem</span>
      <button type="button" class="kn-tl" onclick="knihaListuj(1)">${jm(dalsi, 1)}${KN_IKO.vpravo}</button>
    </div>
  </div>`;
  knihaTahy(el);
}
//  Otočení listu. Animace: list se sklopí kolem hřbetu, po překreslení se nový rozloží.
let _knihaAnim = 0;
function knihaListuj(dir) {
  const x = knihaDalsiList(_knihaList, dir, KNIHA_LISTY.length);
  const zmen = () => { _knihaList = x.list; _knihaAnim = dir; if (x.mesic) changeMonth(x.mesic); else renderDenik(); };
  const t = document.getElementById('knihaTelo');
  const klid = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!t || !t.animate || klid) { zmen(); _knihaAnim = 0; knihaNahoru(); return; }
  t.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
  const a = t.animate([{ transform: 'perspective(1400px) rotateY(0deg)', opacity: 1 }, { transform: `perspective(1400px) rotateY(${dir > 0 ? -75 : 75}deg)`, opacity: .15 }], { duration: 170, easing: 'ease-in' });
  a.onfinish = () => {
    zmen(); knihaNahoru();
    const n = document.getElementById('knihaTelo'); _knihaAnim = 0;
    if (n && n.animate) { n.style.transformOrigin = dir > 0 ? 'right center' : 'left center';
      n.animate([{ transform: `perspective(1400px) rotateY(${dir > 0 ? 75 : -75}deg)`, opacity: .15 }, { transform: 'perspective(1400px) rotateY(0deg)', opacity: 1 }], { duration: 210, easing: 'ease-out' }); }
  };
}
function knihaNahoru() { const k = document.querySelector('#denikContent .kniha'); if (k && k.scrollIntoView) { try { const r = k.getBoundingClientRect(); if (r.top < 0) k.scrollIntoView({ block: 'start' }); } catch (e) {} } }
function knihaNaList(i) { if (i === _knihaList) return; _knihaList = i; renderDenik(); }
function knihaNaMesic(y, m, list) {
  if (typeof list === 'number') _knihaList = list;
  S.curYear = y; S.curMonth = m;
  if (typeof updateMLabel === 'function') updateMLabel();
  knihaOknoZavri();
  if (typeof _rp_force === 'function') _rp_force(); else renderDenik();
}
function knihaZalozka() { const d = new Date(); knihaNaMesic(d.getFullYear(), d.getMonth(), 0); }
//  Tažení prstem do stran. Nelistuje se nad vodorovně posuvným obsahem (grafy, Osa života), poli pro psaní ani záložkami.
function knihaTahy(el) {
  const t = el.querySelector('#knihaTelo'); if (!t || t._knTahy) return; t._knTahy = 1;
  let x0 = 0, y0 = 0, ok = false;
  const blok = n => {
    for (let e = n; e && e !== t; e = e.parentElement) {
      if (e.dataset && e.dataset.noswipe) return true;
      const tg = e.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || tg === 'CANVAS') return true;
      if (e.scrollWidth > e.clientWidth + 8) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    }
    return false;
  };
  t.addEventListener('touchstart', e => { const p = e.touches[0]; ok = e.touches.length === 1 && !blok(e.target); x0 = p.clientX; y0 = p.clientY; }, { passive: true });
  t.addEventListener('touchend', e => {
    if (!ok) return; ok = false;
    const p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0;
    if (Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 2.2) knihaListuj(dx < 0 ? 1 : -1);
  }, { passive: true });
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
    <span class="kn-stitek">Stránky mimo měsíce</span>
    <button type="button" class="kn-ob" onclick="knihaOknoZavri();knihaNaList(2)"><span></span><span class="kn-ruka" style="color:inherit">Úkolníček</span><span style="font-size:.76rem;color:var(--kp-tlum)">${otevrene} otevřených</span></button>
    <button type="button" class="kn-ob" onclick="knihaOknoZavri();knihaNaList(3)"><span></span><span class="kn-ruka" style="color:inherit">Dlužníček</span><span style="font-size:.76rem;color:var(--kp-tlum)">${knihaData().dluhy.filter(d => d && knihaDluhZbyva(d) > 0).length} otevřených</span></button>`);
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
    <div class="kn-pozn" style="margin-top:6px">Vybráno: ${KNIHA_INK[cfg.ink].nazev.toLowerCase()}. Čísla, která doplňuje appka, zůstávají tiskacím písmem.</div>
    <span class="kn-stitek">Diktování</span>
    <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;font-size:.84rem"><span><b>Mikrofon u polí pro psaní</b><br><span class="kn-pozn">${knihaMicUmi() ? 'Řeč rozpoznává prohlížeč, potřebuje internet.' : 'Tento prohlížeč diktování neumí – použij mikrofon na klávesnici.'}</span></span><input type="checkbox" ${cfg.mic ? 'checked' : ''} ${knihaMicUmi() ? '' : 'disabled'} onchange="knihaNastav('mic',this.checked)" style="width:24px;height:24px;accent-color:var(--kp-text);flex:none"></label>
    <button type="button" class="kn-btn plny" style="width:100%;margin-top:12px" onclick="knihaOknoZavri()">Hotovo</button>`);
}

if (typeof window !== 'undefined') Object.assign(window, { KNIHA_LISTY, KNIHA_SKINY, KNIHA_PISMA, KNIHA_INK, knihaRender, knihaDnyPrepni, knihaListuj, knihaNaList, knihaNaMesic, knihaZalozka, knihaObsah, knihaHledani, knihaHledaniKresli, knihaVzhled, knihaNastav, knihaOknoZavri, knihaMic, knihaZapis, knihaZapisDen, knihaSplneno, knihaUkolPridej, knihaUkolPrepni, knihaUkolSmaz, knihaDluhPridej, knihaSplatka, knihaSplatkaSmaz, knihaDluhSmaz, knihaUkolyMesice, knihaDluhZbyva, knihaDluhSplaceno, knihaHledej, knihaDalsiList, knihaObsahRoku, knihaCfgZ, knihaDataZ, knihaYm });
