// FinanceFlow · v13.30 · razitka.js · 2026-12-29
// ══════════════════════════════════════════════════════════════════════
//  RAZÍTKA A MISE V DENÍKU (TODO-395, Milan 28.–29. 12.: odměna za misi = razítko, styly A + C)
//   • Deník → Vybarvování → „Moje mise“ a „Razítka měsíce“ · styl A = turistické razítko s obrázkem
//   • Deník → Dlužníček → zaplacený dluh · styl C = gumové „SPLACENO“
//   • Deník → Kronika → „Sbírka razítek“ za rok
//  Mise žijí v S.kniha.mise = [{ id, druh, od, do, kat, sub, cil, text, splneno }] (synchronizuje se s Deníkem).
//  Co jde poznat z transakcí a účtenek, se vyhodnocuje samo při každém zobrazení – nikam se neukládá, takže
//  dodatečně zapsaná platba výsledek opraví. Ručně se odškrtává jen nákup podle seznamu a vlastní mise.
// ══════════════════════════════════════════════════════════════════════

//  Obrázky v poli 48 × 48, kreslí se barvou razítka
const RAZ_MOTIV = {
  hrnek: '<path d="M11 18h22v13a7 7 0 0 1-7 7h-8a7 7 0 0 1-7-7z"/><path d="M33 21h4a4 4 0 0 1 0 9h-4"/><path d="M17 13c0-3 3-3 3-6M25 13c0-3 3-3 3-6"/><path d="M7 41L41 9" stroke-width="3.4"/>',
  mince: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="10"/><path d="M8 40L40 8" stroke-width="3.4"/>',
  kalendar: '<rect x="8" y="11" width="32" height="28" rx="3"/><path d="M8 19h32M16 7v7M32 7v7"/><path d="M17 29l5 5 10-10" stroke-width="3.4"/>',
  rada: '<circle cx="11" cy="30" r="6"/><circle cx="24" cy="30" r="6"/><circle cx="37" cy="30" r="6"/><path d="M8.500 30l2 2 3-4M21.500 30l2 2 3-4M34.500 30l2 2 3-4M11 17h26M32 12l5 5-5 5"/>',
  prase: '<path d="M9 25c0-7 7-11 15-11 3 0 6 .5 8 1.500l5-3-1 6c2 1.500 3 3 3.500 5H42v7h-4c-1 2-2.500 3.500-4 4.500V39h-6v-3h-8v3h-6v-5c-3-2-5-5-5-9z"/><path d="M20 10h9" stroke-width="3.2"/><circle cx="33" cy="22" r="1.300" fill="currentColor"/>',
  kosik: '<path d="M6 10h5l5 21h19l4-15H13"/><circle cx="19" cy="38" r="2.600"/><circle cx="33" cy="38" r="2.600"/><path d="M20 23l4 4 7-7" stroke-width="3"/>',
  uctenka: '<path d="M13 7h22v34l-4-3-3.500 3-3.500-3-3.500 3-3.500-3-4 3z"/><path d="M18 15h12M18 21h12M18 27h7"/>',
  hrnec: '<path d="M10 21h28v13a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z"/><path d="M5 25h5M38 25h5M8 21h32"/><path d="M17 15c0-3 3-3 3-6M27 15c0-3 3-3 3-6"/>',
  pero: '<path d="M9 39l3-10L32 9l7 7-20 20z"/><path d="M27 14l7 7M9 39l6-6"/><path d="M24 41h15"/>',
  hora: '<path d="M5 39l13-22 7 11 5-7 13 18z"/><path d="M18 17V6l9 3.500-9 3.500"/>',
  retez: '<path d="M20 28l-5 5a6 6 0 0 1-8-8l6-6a6 6 0 0 1 8 0"/><path d="M28 20l5-5a6 6 0 0 1 8 8l-6 6a6 6 0 0 1-8 0"/><path d="M19 11l2 5M29 37l-2-5M11 14l3 3M37 34l-3-3"/>',
  plus: '<path d="M7 39h34M11 39V30h6v9M21 39V23h6v16M31 39V15h6v24"/><path d="M10 20L22 11l5 3 10-8M31 6h6v6"/>',
  bota: '<path d="M9 12h12l3 10c3 4 9 5 14 7 3 1 4 4 3 7H9z"/><path d="M9 31h32M23 19l-4 1M25 23l-4 2"/>',
  ukoly: '<rect x="11" y="9" width="26" height="32" rx="3"/><path d="M19 9V6h10v3M17 19l2 2 4-4M27 19h5M17 30l2 2 4-4M27 30h5"/>',
  srdce: '<path d="M24 40L9 25a9 9 0 0 1 0-13 9 9 0 0 1 13 0l2 2 2-2a9 9 0 0 1 13 0 9 9 0 0 1 0 13z"/><path d="M17 24l5 5 10-10" stroke-width="3"/>',
  hvezda: '<path d="M24 6l5.500 11.500 12.500 1.700-9.200 8.700 2.300 12.500L24 34.300 12.900 40.400l2.300-12.500L6 19.200l12.500-1.700z"/>',
};
//  Barvy inkoustu: [na světlém papíře, na tmavém papíře]
const RAZ_BARVA = { cervena: ['#a3282c', '#f4a19c'], modra: ['#24407a', '#a9c0ff'], zelena: ['#1f6a45', '#8fdca8'], fialova: ['#5a3a86', '#cdb6f3'] };
let _razId = 0;
function _razInk(b) {
  let t = false; try { t = !!KNIHA_SKINY[knihaCfg().skin].tmavy; } catch (e) { t = false; }
  return (RAZ_BARVA[b] || RAZ_BARVA.modra)[t ? 1 : 0];
}
const _razOtoc = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return (h % 13) - 6; };   // stálé mírné natočení −6° až 6°
function _razOblouk(txt, r, dole, vel, ls) {
  const i = 'raz' + (++_razId), v = vel * Math.min(1, 13 / Math.max(1, txt.length));
  return `<path id="${i}" d="M${80 - r} 80A${r} ${r} 0 0 ${dole ? 0 : 1} ${80 + r} 80" fill="none"/><text font-family="'Instrument Sans',system-ui,sans-serif" font-size="${v.toFixed(1)}" font-weight="800" letter-spacing="${ls}" fill="currentColor"><textPath href="#${i}" startOffset="50%" text-anchor="middle">${_knE(txt)}</textPath></text>`;
}
//  Styl A: turistické razítko
function razTurist(x, sirka) {
  const N = 28, b = Array.from({ length: N }, (_, i) => [80 + 74 * Math.cos(2 * Math.PI * i / N), 80 + 74 * Math.sin(2 * Math.PI * i / N)]), rr = (74 * Math.sin(Math.PI / N)).toFixed(1);
  const okraj = `M${b[0][0].toFixed(1)} ${b[0][1].toFixed(1)}` + b.slice(1).concat([b[0]]).map(p => `A${rr} ${rr} 0 0 1 ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  return `<svg class="raz-svg" role="img" aria-label="Razítko: ${_knE(x.nazev)}, ${_knE(x.dole)}" viewBox="0 0 160 160" width="${sirka || 130}" style="color:${_razInk(x.barva)};transform:rotate(${_razOtoc(x.id + x.dole)}deg)">
    <path d="${okraj}" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="80" cy="80" r="67" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="80" cy="80" r="44" fill="none" stroke="currentColor" stroke-width="1.3"/>
    ${_razOblouk(String(x.nahore).toUpperCase(), 50.5, false, 12.5, .9)}${_razOblouk(String(x.dole).toUpperCase(), 60, true, 11, .8)}<circle cx="25" cy="80" r="2" fill="currentColor"/><circle cx="135" cy="80" r="2" fill="currentColor"/>
    <g transform="translate(46 46) scale(1.42)" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${RAZ_MOTIV[x.motiv] || RAZ_MOTIV.hvezda}</g></svg>`;
}
//  Styl C: gumové razítko
function razGuma(slovo, pod, sirka) {
  return `<svg class="raz-svg" role="img" aria-label="${_knE(slovo)} ${_knE(pod)}" viewBox="0 0 200 78" width="${sirka || 170}" style="color:${_razInk('cervena')};transform:rotate(-5deg)"><rect x="3" y="3" width="194" height="72" rx="9" fill="none" stroke="currentColor" stroke-width="4"/><rect x="9" y="9" width="182" height="60" rx="5" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <text x="100" y="${pod ? 42 : 48}" text-anchor="middle" font-family="'Instrument Sans',system-ui,sans-serif" font-size="27" font-weight="800" letter-spacing="2.5" fill="currentColor">${_knE(slovo)}</text>${pod ? `<text x="100" y="60" text-anchor="middle" font-family="'Instrument Sans',system-ui,sans-serif" font-size="11" font-weight="700" letter-spacing=".6" fill="currentColor">${_knE(pod)}</text>` : ''}</svg>`;
}

// ── mise ─────────────────────────────────────────────────────────────
const MISE_DRUHY = {
  bez:     { nazev: 'Bez útraty za jednu kategorii', kr: 'Bez útraty', motiv: 'mince', barva: 'cervena', kat: 1, obdobi: 1 },
  doma:    { nazev: 'Vařit doma – žádná restaurace ani rozvoz', kr: 'Vařím doma', motiv: 'hrnec', barva: 'cervena', obdobi: 1 },
  pesky:   { nazev: 'Po svých – žádné tankování ani taxi', kr: 'Po svých', motiv: 'bota', barva: 'zelena', obdobi: 1 },
  odlozit: { nazev: 'Odložit stranou částku', kr: 'Odloženo', motiv: 'prase', barva: 'fialova', cil: 'Kolik Kč' },
  uctenky: { nazev: 'Naskenovat účtenky', kr: 'Účtenky', motiv: 'uctenka', barva: 'modra', cil: 'Kolik účtenek' },
  seznam:  { nazev: 'Nakoupit jen podle seznamu', kr: 'Podle seznamu', motiv: 'kosik', barva: 'modra', rucne: 1 },
  vlastni: { nazev: 'Vlastní mise', kr: 'Moje mise', motiv: 'hvezda', barva: 'fialova', rucne: 1, text: 1 },
};
const _razBez = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const _razDen = iso => `${+iso.slice(8, 10)}. ${+iso.slice(5, 7)}.`;
function miseVse() { const K = knihaData(); if (!Array.isArray(K.mise)) K.mise = K.mise && typeof K.mise === 'object' ? Object.values(K.mise) : []; return K.mise; }
function _miseTxt(t, D) { const c = (D.categories || []).find(x => x && x.id === (t.catId || t.category)); return _razBez(`${c ? c.name : ''} ${t.subcat || ''}`); }
//  Platba, která misi pokazila (nebo null). Přesuny, vyrovnání a celek rozdělené platby se nepočítají.
function miseChyba(ms, D) {
  const od = ms.od, doo = ms.do;
  const vadi = ms.druh === 'bez' ? t => (t.catId || t.category) === ms.kat && (!ms.sub || t.subcat === ms.sub)
    : ms.druh === 'doma' ? t => { const x = _miseTxt(t, D); return /restaurac|rozvoz|fast ?food|kebab|pizz|mcdonald|\bkfc\b|burger|catering/.test(x) || /^jidlo & piti\s*$/.test(x); }
    : t => /paliv|benzin|nafta|tankov|taxi|uber/.test(_miseTxt(t, D));
  return (D.transactions || []).filter(t => t && t.type === 'expense' && !t.isBalancing && !t.splitParent && !(typeof isTransferTx === 'function' && isTransferTx(t))
    && String(t.date).slice(0, 10) >= od && String(t.date).slice(0, 10) <= doo && vadi(t)).sort((a, b) => String(a.date) < String(b.date) ? -1 : 1)[0] || null;
}
//  Stav mise: { stav: 'bezi' | 'splneno' | 'nevyslo', pozn, kdy }
function miseStav(ms, D, dnes) {
  const X = MISE_DRUHY[ms.druh]; if (!X) return { stav: 'nevyslo', pozn: '' };
  if (X.rucne) return ms.splneno ? { stav: 'splneno', kdy: ms.splneno, pozn: `splněno ${_razDen(ms.splneno)}` } : { stav: ms.do < dnes ? 'nevyslo' : 'bezi', pozn: ms.do < dnes ? 'měsíc skončil' : `do ${_razDen(ms.do)}` };
  if (X.obdobi) {
    const ch = miseChyba(ms, D);
    if (ch) return { stav: 'nevyslo', pozn: `${_razDen(String(ch.date).slice(0, 10))} ${ch.name || 'platba'}` };
    if (ms.do < dnes) return { stav: 'splneno', kdy: ms.do, pozn: `${_razDen(ms.od)} – ${_razDen(ms.do)}` };
    const dni = (a, b) => Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 86400000) + 1;
    return { stav: 'bezi', pozn: ms.od > dnes ? `začíná ${_razDen(ms.od)}` : `den ${dni(ms.od, dnes)} z ${dni(ms.od, ms.do)}` };
  }
  const y = +ms.od.slice(0, 4), m = +ms.od.slice(5, 7) - 1; let mam = 0;
  if (ms.druh === 'uctenky') mam = (D.receipts || []).filter(r => r && String(r.date || '').slice(0, 7) === ms.od.slice(0, 7)).length;
  else if (typeof radarOdlozeno === 'function') mam = Math.max(0, radarOdlozeno(getTx(m, y, D), D).cisty);
  const txt = ms.druh === 'uctenky' ? `${mam} z ${ms.cil}` : `${_knKc(mam)} z ${_knKc(ms.cil)}`;
  if (mam >= ms.cil) return { stav: 'splneno', kdy: ms.do < dnes ? ms.do : dnes, pozn: txt };
  return { stav: ms.do < dnes ? 'nevyslo' : 'bezi', pozn: txt };
}
function miseNazev(ms, D) {
  const X = MISE_DRUHY[ms.druh] || {};
  if (ms.druh === 'vlastni') return ms.text || X.nazev;
  if (ms.druh === 'bez') { const c = ((D && D.categories) || []).find(x => x && x.id === ms.kat); return `Bez útraty: ${ms.sub || (c ? c.name : 'kategorie')}`; }
  if (ms.druh === 'odlozit') return `Odložit stranou ${_knKc(ms.cil)}`;
  if (ms.druh === 'uctenky') return `Naskenovat účtenky: ${ms.cil}`;
  return X.nazev;
}
function misePridej(ym) {
  if (knihaJenCteni()) return;
  const g = i => ((document.getElementById(i) || {}).value || '').trim(), druh = g('miseDruh'), X = MISE_DRUHY[druh], hl = t => { if (typeof showToast === 'function') showToast(t); };
  if (!X) return;
  const dnes = knihaIso(new Date()), y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1, konec = knihaIso(new Date(y, m + 1, 0));
  if (konec < dnes) return;
  const od = dnes.slice(0, 7) === ym && X.obdobi ? dnes : ym + '-01', ms = { id: typeof uid === 'function' ? uid() : 'm' + Date.now(), druh, od, do: konec };
  if (X.obdobi && g('miseObdobi') !== 'mesic') { const d = new Date(+od.slice(0, 4), +od.slice(5, 7) - 1, +od.slice(8, 10) + 6); ms.do = knihaIso(d); }
  if (X.kat) { const [k, s] = g('miseKat').split('|'); if (!k) { hl('Vyber kategorii'); return; } ms.kat = k; if (s) ms.sub = decodeURIComponent(s); }
  if (X.cil) { const c = parseFloat(g('miseCil').replace(/\s/g, '').replace(',', '.')); if (!(c > 0)) { hl(druh === 'uctenky' ? 'Napiš, kolik účtenek' : 'Napiš částku'); return; } ms.cil = Math.round(c); }
  if (X.text) { const t = g('miseText').slice(0, 80); if (!t) { hl('Napiš, co chceš zvládnout'); return; } ms.text = t; }
  miseVse().push(ms); knihaUloz();
}
function miseHotovo(id) {
  const x = miseVse().find(q => q && q.id === id); if (!x || knihaJenCteni() || !(MISE_DRUHY[x.druh] || {}).rucne) return;
  if (x.splneno) delete x.splneno;
  else { const dnes = knihaIso(new Date()); x.splneno = dnes > x.do ? x.do : dnes < x.od ? x.od : dnes; if (typeof showToast === 'function') showToast('Razítko je tvoje'); }
  knihaUloz();
}
function miseSmaz(id) { if (knihaJenCteni()) return; const K = knihaData(); K.mise = miseVse().filter(q => q && q.id !== id); knihaUloz(); }
function miseFormDruh(v) {   // ukáže jen pole, která druh mise potřebuje
  const X = MISE_DRUHY[v] || {}, u = (i, on) => { const e = document.getElementById(i); if (e) e.style.display = on ? '' : 'none'; };
  u('miseRKat', X.kat); u('miseRObdobi', X.obdobi); u('miseRCil', X.cil); u('miseRText', X.text);
  const l = document.getElementById('miseCilL'); if (l && X.cil) l.textContent = X.cil;
}

// ── razítka ──────────────────────────────────────────────────────────
//  Vzhled razítek, která vznikají sama (knihaRazitka v denik-kniha.js – klíč = název)
const RAZ_MESIC = {
  'V plusu': { nahore: 'V plusu', motiv: 'plus', barva: 'zelena' },
  '5 dní bez útraty': { nahore: '5 dní klid', motiv: 'kalendar', barva: 'zelena' },
  '3 dny bez útraty v řadě': { nahore: '3 dny v řadě', motiv: 'rada', barva: 'modra' },
  'Předsevzetí splněno': { nahore: 'Předsevzetí', motiv: 'srdce', barva: 'cervena' },
  'Úkoly hotové': { nahore: 'Úkoly hotové', motiv: 'ukoly', barva: 'modra' },
  'Zápis každý den': { nahore: 'Každý den', motiv: 'pero', barva: 'fialova' },
};
//  Co se o měsíci ví (stejné podklady jako list Vybarvování)
function razPodklad(D, m, y) {
  const ym = knihaYm(y, m), K = knihaData(), M = (K.mesice && K.mesice[ym]) || {}, X = knihaDnyBezUtraty(D, m, y), txs = getTx(m, y, D) || [], dnesYm = knihaIso(new Date()).slice(0, 7);
  const uk = knihaUkolyMesice(K.ukoly, ym, dnesYm), ziv = txs.length > 0;
  return knihaRazitka({ uzavreny: ym < dnesYm, saldo: Math.round(incSum(txs, D) - expSum(txs, D)), bez: ziv ? X.bez : 0, nejRada: ziv ? X.nejRada : 0, splneno: M.splneno, ukolu: uk.length,
    otevrenych: uk.filter(x => x.stav !== 'hotovo').length, prozito: X.prozito, zapsanychDni: Object.keys(M.dny || {}).filter(d => +d <= X.prozito).length });
}
//  Získaná razítka měsíce: [{ id, nazev, nahore, dole, motiv, barva, kdy }]
function razitkaMesice(D, m, y) {
  const ym = knihaYm(y, m), dole = `${CZ_M[m]} ${y}`, dnes = knihaIso(new Date()), out = [];
  razPodklad(D, m, y).forEach(r => { if (r.ma) out.push(Object.assign({ id: r.nazev, nazev: r.nazev, dole }, RAZ_MESIC[r.nazev] || { nahore: r.nazev, motiv: 'hvezda', barva: 'modra' })); });
  miseVse().forEach(ms => { if (!ms || !MISE_DRUHY[ms.druh]) return;
    const s = miseStav(ms, D, dnes); if (s.stav !== 'splneno' || String(s.kdy).slice(0, 7) !== ym) return;
    const X = MISE_DRUHY[ms.druh], nz = miseNazev(ms, D), co = ms.druh === 'bez' ? nz.replace('Bez útraty: ', '') : '';
    out.push({ id: ms.id, nazev: nz, dole, nahore: co && co.length <= 15 ? co : X.kr, motiv: /kav|kofein/.test(_razBez(co)) ? 'hrnek' : X.motiv, barva: X.barva }); });
  ((knihaData().dluhy) || []).forEach(d => { if (!d || !(d.castka > 0) || knihaDluhZbyva(d) > 0 || !d.splatky.length) return;
    const kdy = d.splatky.map(s => String(s.d)).sort().pop(); if (kdy.slice(0, 7) === ym) out.push({ id: d.id, nazev: `Splaceno: ${d.kdo}`, nahore: 'Splaceno', dole, motiv: 'retez', barva: 'cervena' }); });
  (D.wishes || []).forEach(w => { if (!w || !w.isGoal || !w.done || !w.doneAt) return; const k = new Date(w.doneAt);
    if (k.getFullYear() === y && k.getMonth() === m) out.push({ id: 'cil' + w.id, nazev: `Cíl: ${w.name}`, nahore: 'Cíl splněn', dole, motiv: 'hora', barva: 'modra' }); });
  return out;
}
const _razMriz = (l, sirka) => `<div class="raz-mriz">${l.map(x => `<div>${razTurist(x, sirka)}<span>${_knE(x.nazev)}</span></div>`).join('')}</div>`;

//  Deník → Vybarvování: dva papíry – mise a razítka měsíce
function razitkaListHTML(D, m, y) {
  const ym = knihaYm(y, m), ro = knihaJenCteni(), dnes = knihaIso(new Date()), minuly = ym < dnes.slice(0, 7);
  const h2 = t => `<div class="kn-h" style="font-size:calc(1.2rem*var(--kp-fs))">${t}</div>`;
  const moje = miseVse().filter(x => x && MISE_DRUHY[x.druh] && x.od.slice(0, 7) <= ym && x.do.slice(0, 7) >= ym).map(x => ({ x, s: miseStav(x, D, dnes) }));
  const radek = ({ x, s }) => { const r = MISE_DRUHY[x.druh].rucne;
    return `<div style="display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--kp-linka);padding:10px 0"><div style="flex:1;min-width:0"><span class="kn-ruka" style="display:block">${_knE(miseNazev(x, D))}</span>
      <span style="font-size:.76rem;color:${s.stav === 'splneno' ? _razInk('zelena') : 'var(--kp-tlum)'};font-weight:700">${s.stav === 'splneno' ? 'Splněno' : s.stav === 'nevyslo' ? 'Nevyšlo to' : 'Běží'}${s.pozn ? ` <span style="font-weight:400;margin-left:6px">${_knE(s.pozn)}</span>` : ''}</span></div>
      ${!ro && r && (s.stav !== 'nevyslo') ? `<button type="button" class="kn-btn maly" onclick="miseHotovo('${x.id}')">${x.splneno ? 'Vrátit' : 'Mám hotovo'}</button>` : ''}${ro ? '' : `<button type="button" class="kn-x" aria-label="Smazat misi" onclick="miseSmaz('${x.id}')">×</button>`}</div>`; };
  const kats = (D.categories || []).filter(c => c && (c.type === 'expense' || c.type === 'both') && !c.archived);
  const volby = kats.map(c => `<option value="${_knE(c.id)}">${_knE(c.name)}</option>` + (c.subs || []).filter(s => typeof s === 'string').map(s => `<option value="${_knE(c.id)}|${encodeURIComponent(s)}">${_knE(c.name)} › ${_knE(s)}</option>`).join('')).join('');
  const pole = 'class="kn-pole kn-ram" style="font-family:var(--kp-tisk);font-size:.9rem;margin-top:3px"', sk = 'style="margin-top:10px;display:none"';
  const form = ro || minuly ? '' : `<details style="margin-top:12px"><summary class="kn-btn" style="display:inline-flex;align-items:center;list-style:none">Přidat misi</summary>
      <div style="margin-top:12px"><label class="kn-pozn" for="miseDruh">Co chceš zkusit</label><select id="miseDruh" ${pole} onchange="miseFormDruh(this.value)">${Object.keys(MISE_DRUHY).map(k => `<option value="${k}">${MISE_DRUHY[k].nazev}</option>`).join('')}</select></div>
      <div id="miseRKat" style="margin-top:10px"><label class="kn-pozn" for="miseKat">Bez útraty za</label><select id="miseKat" ${pole}><option value="">– vyber –</option>${volby}</select></div>
      <div id="miseRObdobi" style="margin-top:10px"><label class="kn-pozn" for="miseObdobi">Jak dlouho</label><select id="miseObdobi" ${pole}><option value="tyden">7 dní</option><option value="mesic">do konce měsíce</option></select></div>
      <div id="miseRCil" ${sk}><label class="kn-pozn" for="miseCil" id="miseCilL">Kolik</label><input id="miseCil" type="text" inputmode="decimal" ${pole}></div>
      <div id="miseRText" ${sk}><label class="kn-pozn" for="miseText">Co chceš zvládnout</label><input id="miseText" type="text" maxlength="80" placeholder="např. prodat staré kolo" ${pole}></div>
      <button type="button" class="kn-btn plny" style="margin-top:12px;width:100%" onclick="misePridej('${ym}')">Přijmout misi</button></details>`;
  const mam = razitkaMesice(D, m, y), jeste = razPodklad(D, m, y).filter(r => !r.ma);
  return `<div class="kn-papir">${h2('Moje mise')}
      <div class="kn-pozn">Dej si malý úkol a za splnění dostaneš razítko. Většinu pozná aplikace sama z transakcí a účtenek.</div>
      ${moje.length ? `<div style="margin-top:6px">${moje.map(radek).join('')}</div>` : `<div class="kn-pozn" style="font-style:italic;padding:8px 0 0">${minuly ? 'V tomto měsíci žádná mise nebyla.' : 'Zatím žádná mise.'}</div>`}${form}</div>
    <div class="kn-papir">${h2('Razítka měsíce')}
      ${mam.length ? _razMriz(mam, 130) : `<div class="kn-pozn" style="font-style:italic;padding:8px 0">${minuly ? 'Tento měsíc je bez razítek.' : 'Zatím žádné razítko.'}</div>`}
      ${jeste.length && !minuly ? `<span class="kn-stitek">Ještě můžeš získat</span>${jeste.map(r => `<div style="display:flex;justify-content:space-between;gap:14px;font-size:.84rem;border-bottom:1px solid var(--kp-linka);padding:8px 0"><span>${_knE(r.nazev)}</span><span style="color:var(--kp-tlum);text-align:right">${_knE(r.pozn)}</span></div>`).join('')}` : ''}
      <div class="kn-pozn" style="margin-top:10px">Všechna razítka roku najdeš v Kronice.</div></div>`;
}
//  Deník → Kronika: sbírka za rok, nejnovější první
let _razVse = false;
function razitkaRoku(D, y) { const dnes = new Date(), out = []; for (let m = y < dnes.getFullYear() ? 11 : y > dnes.getFullYear() ? -1 : dnes.getMonth(); m >= 0; m--) out.push(...razitkaMesice(D, m, y)); return out; }
function razitkaSbirkaHTML(D, y) {
  const l = razitkaRoku(D, y), n = l.length;
  return `<div class="kn-kap"><span>Kapitola V</span>Sbírka razítek</div><div class="kn-obal"><div class="kn-papir" id="razSbirka">
    <div class="kn-pozn">${n ? `Rok ${y}: <b>${n} ${n === 1 ? 'razítko' : n < 5 ? 'razítka' : 'razítek'}</b>` : `V roce ${y} zatím žádné razítko. Mise si dáš na listu Vybarvování.`}</div>
    ${n ? _razMriz(_razVse ? l : l.slice(0, 9), 92) : ''}${n > 9 ? `<button type="button" class="kn-btn maly" style="margin-top:12px" onclick="razSbirkaVse(${y})">${_razVse ? 'Ukázat méně' : `Ukázat všech ${n}`}</button>` : ''}</div></div>`;
}
function razSbirkaVse(y) { _razVse = !_razVse; const e = document.getElementById('razSbirka'); if (!e || !e.closest) return; const o = document.createElement('div'); o.innerHTML = razitkaSbirkaHTML(getData(), y); const n = o.querySelector('#razSbirka'); if (n) e.replaceWith(n); }
Object.assign(window, { razTurist, razGuma, razitkaMesice, razitkaListHTML, razitkaSbirkaHTML, razSbirkaVse, misePridej, miseHotovo, miseSmaz, miseFormDruh, miseStav });
