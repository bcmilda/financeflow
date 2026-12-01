// FinanceFlow · v12.50 · tracker.js · 2026-11-14
// ══════════════════════════════════════════════════════
//  S29 (Milan): 📍 TRACKER – jak často něco děláš
//  cesta: Měřidla → 📍 Tracker
//
//  Náčrt Milana: tenká čára = dny, výstupky = dny s výskytem, na konci gradientní
//  koule „Dnes“ – klepnutím se zapíše výstupek. Detail: kalendář, měsíční graf,
//  rozložení podle dne v týdnu, statistiky.
//  Režim: „ano“ = den ano/ne (druhé klepnutí zruší) · „pocet“ = každé klepnutí +1.
//  Zdarma. Zatím BEZ propojení s financemi (TODO-389).
//
//  Data: users/{uid}/tracker/{id} = {id, nazev, barva, rezim, kdy, z: {'RRRR-MM-DD': n}}
//  (vlastní uzel jako vozidla – pravidla kryje users/$uid/$other, rules se nemění).
//  Zápis dne jde jen na …/z/{den}, úprava trackeru PATCH bez z → nic se nepřepíše.
// ══════════════════════════════════════════════════════

const TRK_BARVY = [['Modrá', '#60a5fa'], ['Jantarová', '#fbbf24'], ['Zelená', '#34d399'], ['Fialová', '#c084fc'], ['Růžová', '#f472b6'], ['Oranžová', '#fb923c'], ['Tyrkysová', '#22d3ee']];
const TRK_NAVRHY = ['Holič', 'Pivo', 'Běh', 'Vitamíny', 'Posilovna', 'Káva'];
const TRK_OBDOBI = { 30: '30 dní', 90: '3 měsíce', 365: 'Rok' };
const _TRK_URL = uid => `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/tracker`;
const _TRK_MES = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const _TRK_MES_ZKR = ['led', 'úno', 'bře', 'dub', 'kvě', 'čer', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
const _TRK_DNY = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

let _trackery = null;                 // {id: tracker}
let _trkView = { v: 'seznam', id: null, mesic: null, den: null, obdobi: 30, form: null };

// ── datum (čisté funkce) ──
function trkIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function trkZIso(iso) { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); }
function trkPosun(iso, dni) { const d = trkZIso(iso); d.setDate(d.getDate() + dni); return trkIso(d); }
function trkRozdil(a, b) { return Math.round((trkZIso(b) - trkZIso(a)) / 86400000); }   // b − a ve dnech (DST-safe díky round)
function trkDatumKratce(iso) { const d = trkZIso(iso); return d.getDate() + '. ' + (d.getMonth() + 1) + '.'; }
function trkDnes() { return trkIso(new Date()); }

// ── hodnota dne podle režimu ──
function trkHodnota(t, iso) {
  const n = Math.max(0, parseInt((t && t.z && t.z[iso]) || 0, 10) || 0);
  return t && t.rezim === 'pocet' ? n : (n > 0 ? 1 : 0);
}
//  Co udělá klepnutí na „Dnes“ (nebo + v kalendáři): ano → přepne 0/1 · počet → +1
function trkPoKlepnuti(t, iso) {
  const n = trkHodnota(t, iso);
  return t.rezim === 'pocet' ? n + 1 : (n ? 0 : 1);
}

// ── statistiky (čisté, testuje tools/smoke_tracker.js) ──
function trkDnyAktivni(t, doIso) {
  return Object.keys((t && t.z) || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && trkHodnota(t, k) > 0 && (!doIso || k <= doIso)).sort();
}
function trkStat(t, dnes) {
  const dny = trkDnyAktivni(t, dnes);
  const mes = dnes.slice(0, 7), minIso = trkIso(new Date(trkZIso(dnes).getFullYear(), trkZIso(dnes).getMonth() - 1, 1)).slice(0, 7);
  let tentoMesic = 0, minulyMesic = 0, za30 = 0;
  const od30 = trkPosun(dnes, -29);
  dny.forEach(k => {
    const n = trkHodnota(t, k);
    if (k.slice(0, 7) === mes) tentoMesic += n;
    if (k.slice(0, 7) === minIso) minulyMesic += n;
    if (k >= od30) za30 += n;
  });
  const naposledy = dny.length ? dny[dny.length - 1] : null;
  const predtim = dny.length > 1 ? dny[dny.length - 2] : null;
  // průměrný odstup mezi dny s výskytem (posledních 365 dní)
  const rok = dny.filter(k => k >= trkPosun(dnes, -364));
  let prumOdstup = null;
  if (rok.length >= 2) prumOdstup = trkRozdil(rok[0], rok[rok.length - 1]) / (rok.length - 1);
  // nejdelší pauza mezi dvěma výskyty (celá historie)
  let pauza = null;
  for (let i = 1; i < dny.length; i++) {
    const p = trkRozdil(dny[i - 1], dny[i]) - 1;
    if (p > 0 && (!pauza || p > pauza.dni)) pauza = { dni: p, od: trkPosun(dny[i - 1], 1), do: trkPosun(dny[i], -1) };
  }
  // série po sobě jdoucích dnů končící dnes nebo včera
  let serie = 0;
  if (naposledy && trkRozdil(naposledy, dnes) <= 1) {
    let k = naposledy;
    while (trkHodnota(t, k) > 0) { serie++; k = trkPosun(k, -1); }
  }
  return { tentoMesic, minulyMesic, za30, naposledy, predtim, prumOdstup, pauza, serie, dnes: trkHodnota(t, dnes), celkem: dny.length };
}
function trkCislo(x, des) { return (Math.round(x * Math.pow(10, des)) / Math.pow(10, des)).toString().replace('.', ','); }
//  „každé 3,5 dne“ · „každých 23 dní“ · „každých 5,5 dne“
function trkOdstupText(x) {
  const c = trkCislo(x, 1), cele = Math.round(x * 10) % 10 === 0;
  return x < 5 ? c + ' dne' : c + (cele ? ' dní' : ' dne');
}
function trkKazde(x) { return (x < 5 ? 'každé ' : 'každých ') + trkOdstupText(x); }
function trkDatumRok(iso, dnes) { return trkDatumKratce(iso) + (iso.slice(0, 4) !== dnes.slice(0, 4) ? ' ' + iso.slice(0, 4) : ''); }
function trkDniSlovo(n) { return n === 1 ? 'den' : (n >= 2 && n <= 4 ? 'dny' : 'dní'); }
function trkPred(naposledy, dnes) {
  if (!naposledy) return 'zatím nic';
  const r = trkRozdil(naposledy, dnes);
  return r === 0 ? 'dnes' : r === 1 ? 'včera' : 'před ' + r + ' dny';
}
//  Dva krátké řádky pod čárou v přehledu
function trkStatRadek(t, dnes) {
  const s = trkStat(t, dnes);
  if (!s.celkem) return ['zatím žádný záznam', 'klepni na Dnes'];
  const a = s.tentoMesic ? 'tento měsíc ' + s.tentoMesic + '×' : 'naposledy ' + trkDatumKratce(s.naposledy);
  let b;
  if (s.serie >= 3) b = 'série ' + s.serie + ' ' + trkDniSlovo(s.serie);
  else if (s.prumOdstup != null) b = s.prumOdstup < 1.05 ? 'skoro každý den' : 'průměrně ' + trkKazde(s.prumOdstup);
  else b = 'naposledy ' + trkPred(s.naposledy, dnes);
  return [a, b];
}

// ── čára s výstupky (čisté) ──
//  obdobi 30/90 = po dnech, 365 = po týdnech (52 košů). Vrací body polyline a pozici data.
function trkCara(t, dnes, obdobi, W, base) {
  W = W || 218; base = base || 44;
  const tydny = obdobi >= 365, kosu = tydny ? 52 : obdobi, krok = (W - 8) / kosu;
  const pul = Math.max(1.1, Math.min(3.6, krok * 0.48));
  const kose = [];
  for (let i = 0; i < kosu; i++) {           // i = 0 je nejstarší
    let n = 0, posledni = null;
    const dnu = tydny ? 7 : 1, konec = trkPosun(dnes, -(kosu - 1 - i) * dnu);
    for (let j = 0; j < dnu; j++) { const k = trkPosun(konec, -j); const v = trkHodnota(t, k); if (v && !posledni && k !== dnes) posledni = k; n += v; }   // datum nad výstupkem: nejnovější den kromě dneška
    kose.push({ n, posledni });
  }
  const pts = [[0, base]];
  let datum = null;
  kose.forEach((k, i) => {
    if (!k.n) return;
    const x = Math.round((4 + (i + 0.5) * krok) * 10) / 10, h = Math.min(34, 14 + 7 * k.n);
    pts.push([Math.round((x - pul) * 10) / 10, base], [x, base - h], [Math.round((x + pul) * 10) / 10, base]);
    if (k.posledni) datum = { x, text: trkDatumKratce(k.posledni) };
  });
  pts.push([W, base]);
  return { body: pts.map(p => p.join(',')).join(' '), datum, pocet: kose.reduce((a, k) => a + k.n, 0) };
}

// ── grafy detailu (čisté) ──
function trkMesice(t, dnes, kolik) {
  kolik = kolik || 12;
  const d0 = trkZIso(dnes), out = [];
  for (let i = kolik - 1; i >= 0; i--) {
    const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1), ym = trkIso(d).slice(0, 7);
    out.push({ ym, zkr: _TRK_MES_ZKR[d.getMonth()], n: 0 });
  }
  const idx = {}; out.forEach((m, i) => { idx[m.ym] = i; });
  trkDnyAktivni(t, dnes).forEach(k => { const i = idx[k.slice(0, 7)]; if (i != null) out[i].n += trkHodnota(t, k); });
  return out;
}
function trkTyden(t, dnes) {
  const out = [0, 0, 0, 0, 0, 0, 0];
  trkDnyAktivni(t, dnes).forEach(k => { out[(trkZIso(k).getDay() + 6) % 7] += trkHodnota(t, k); });
  return out;
}
function trkKalendar(t, ym) {                  // mřížka Po–Ne, null = prázdné pole
  const [y, m] = ym.split('-').map(Number), prvni = new Date(y, m - 1, 1), dnu = new Date(y, m, 0).getDate();
  const out = []; for (let i = 0; i < (prvni.getDay() + 6) % 7; i++) out.push(null);
  for (let d = 1; d <= dnu; d++) { const iso = ym + '-' + String(d).padStart(2, '0'); out.push({ d, iso, n: trkHodnota(t, iso) }); }
  return out;
}

// ── úložiště ──
async function loadTrackery(vynutit) {
  if (_trackery !== null && !vynutit) return _trackery;
  if (typeof _isLocalMode !== 'undefined' && _isLocalMode) {
    try { _trackery = JSON.parse(localStorage.getItem('ff_tracker') || '{}') || {}; } catch (e) { _trackery = {}; }
    return _trackery;
  }
  try {
    const uid = window._currentUser?.uid; const tok = await window._currentUser?.getIdToken?.();
    if (!uid || !tok) return _trackery || {};
    const r = await fetch(`${_TRK_URL(uid)}.json?auth=${tok}`);
    _trackery = (r.ok ? await r.json() : null) || {};
  } catch (e) { _trackery = _trackery || {}; }
  return _trackery;
}
async function _trkZapis(cesta, metoda, telo) {
  if (typeof _isLocalMode !== 'undefined' && _isLocalMode) {
    try { localStorage.setItem('ff_tracker', JSON.stringify(_trackery || {})); } catch (e) {} return true;
  }
  try {
    const uid = window._currentUser?.uid; const tok = await window._currentUser?.getIdToken?.();
    if (!uid || !tok) return false;
    const r = await fetch(`${_TRK_URL(uid)}/${cesta}.json?auth=${tok}`, metoda === 'DELETE' ? { method: 'DELETE' }
      : { method: metoda, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) });
    return r.ok;
  } catch (e) { return false; }
}
function trackerySeznam() {
  return Object.values(_trackery || {}).filter(t => t && t.id).sort((a, b) => (a.kdy || 0) - (b.kdy || 0));
}
const _trkEsc = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _trkBarva = b => /^#[0-9a-f]{6}$/i.test(b || '') ? b : '#60a5fa';
function _trkToast(m) { if (typeof showToast === 'function') showToast(m); }

// ── akce ──
async function trkNastavDen(id, iso, n) {
  const t = _trackery && _trackery[id]; if (!t) return;
  t.z = t.z || {};
  n = Math.max(0, Math.min(99, n | 0));
  const stare = t.z[iso];
  if (n) t.z[iso] = n; else delete t.z[iso];
  renderTrackerPage();
  const ok = await _trkZapis(id + '/z/' + iso, n ? 'PUT' : 'DELETE', n);
  if (!ok) {                                                  // vrátit, ať displej neukazuje neuložené
    if (stare) t.z[iso] = stare; else delete t.z[iso];
    renderTrackerPage(); _trkToast('⚠️ Nepodařilo se uložit – zkus to znovu');
  }
}
function trkKlikDnes(id, el) {
  const t = _trackery && _trackery[id]; if (!t) return;
  const dnes = trkDnes(), n = trkPoKlepnuti(t, dnes);
  try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
  _trkView.puls = n > trkHodnota(t, dnes) ? id : null;
  trkNastavDen(id, dnes, n);
  if (n === 0) _trkToast('Dnešní záznam zrušen');
}
function trkVratDnes(id) {
  const t = _trackery && _trackery[id]; if (!t) return;
  const dnes = trkDnes(), n = trkHodnota(t, dnes);
  if (n) trkNastavDen(id, dnes, n - 1);
}
function trkOtevri(id) { _trkView = { v: 'detail', id, mesic: trkDnes().slice(0, 7), den: null, obdobi: _trkView.obdobi }; renderTrackerPage(); _trkNahoru(); }
function trkZpet() { _trkView = { v: 'seznam', id: null, obdobi: _trkView.obdobi }; renderTrackerPage(); _trkNahoru(); }
function trkObdobi(n) { _trkView.obdobi = n; renderTrackerPage(); }
function trkMesic(posun) {
  const [y, m] = _trkView.mesic.split('-').map(Number);
  _trkView.mesic = trkIso(new Date(y, m - 1 + posun, 1)).slice(0, 7); _trkView.den = null; renderTrackerPage();
}
function trkVyberDen(iso) { _trkView.den = _trkView.den === iso ? null : iso; renderTrackerPage(); }
function _trkNahoru() { try { const c = document.querySelector('.content') || document.scrollingElement; c && c.scrollTo && c.scrollTo(0, 0); } catch (e) {} }

function trkNovy(nazev) {
  const pouzite = trackerySeznam().map(t => t.barva);
  const barva = (TRK_BARVY.find(b => !pouzite.includes(b[1])) || TRK_BARVY[0])[1];
  _trkView = { v: 'form', id: null, obdobi: _trkView.obdobi, form: { nazev: nazev || '', barva, rezim: nazev === 'Pivo' || nazev === 'Káva' ? 'pocet' : 'ano' } };
  renderTrackerPage(); _trkNahoru();
  setTimeout(() => { const i = document.getElementById('trkNazev'); if (i && !nazev) i.focus(); }, 30);
}
function trkUpravit(id) {
  const t = _trackery && _trackery[id]; if (!t) return;
  _trkView = { v: 'form', id, obdobi: _trkView.obdobi, form: { nazev: t.nazev, barva: _trkBarva(t.barva), rezim: t.rezim === 'pocet' ? 'pocet' : 'ano' } };
  renderTrackerPage(); _trkNahoru();
}
function _trkFormCti() {
  const f = _trkView.form || {}; const i = document.getElementById('trkNazev');
  if (i) f.nazev = i.value; return f;
}
function trkFormBarva(b) { _trkFormCti().barva = b; renderTrackerPage(); }
function trkFormRezim(r) { _trkFormCti().rezim = r; renderTrackerPage(); }
async function trkFormUloz() {
  const f = _trkFormCti(), nazev = String(f.nazev || '').trim().slice(0, 40);
  if (!nazev) { _trkToast('Zadej název'); const i = document.getElementById('trkNazev'); i && i.focus(); return; }
  _trackery = _trackery || {};
  const meta = { nazev, barva: _trkBarva(f.barva), rezim: f.rezim === 'pocet' ? 'pocet' : 'ano' };
  let id = _trkView.id, ok;
  if (id && _trackery[id]) {
    Object.assign(_trackery[id], meta);
    ok = await _trkZapis(id, 'PATCH', meta);
  } else {
    id = 'trk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    _trackery[id] = Object.assign({ id, kdy: Date.now() }, meta);
    ok = await _trkZapis(id, 'PUT', _trackery[id]);
  }
  if (!ok) { _trkToast('⚠️ Nepodařilo se uložit'); return; }
  _trkView = _trkView.id ? { v: 'detail', id, mesic: trkDnes().slice(0, 7), obdobi: _trkView.obdobi } : { v: 'seznam', obdobi: _trkView.obdobi };
  renderTrackerPage();
}
async function trkSmazat(id) {
  const t = _trackery && _trackery[id]; if (!t) return;
  const n = trkDnyAktivni(t).length;
  if (typeof confirm === 'function' && !confirm(`Smazat tracker „${t.nazev}“${n ? ' i s ' + n + ' zapsanými dny' : ''}? Nejde to vrátit.`)) return;
  const ok = await _trkZapis(id, 'DELETE');
  if (!ok) { _trkToast('⚠️ Nepodařilo se smazat'); return; }
  delete _trackery[id];
  _trkView = { v: 'seznam', obdobi: _trkView.obdobi }; renderTrackerPage();
}

// ── vykreslení ──
function _trkKoule(t, dnes, velka) {
  const n = trkHodnota(t, dnes), b = _trkBarva(t.barva);
  const pod = n ? (t.rezim === 'pocet' ? n + '×' : '✓') : '+';
  const aria = n ? `${t.nazev}: dnes zapsáno${t.rezim === 'pocet' ? ' ' + n + '×, klepnutím přidáš další' : ', klepnutím zrušíš'}` : `${t.nazev}: zapsat dnes`;
  return `<button type="button" class="trk-koule${velka ? ' trk-koule-velka' : ''}${n ? ' zapsano' : ''}${_trkView.puls === t.id ? ' puls' : ''}" style="--trk:${b}" aria-label="${_trkEsc(aria)}" onclick="trkKlikDnes('${t.id}',this)">Dnes<span>${pod}</span></button>`;
}
function _trkRadek(t, dnes) {
  const b = _trkBarva(t.barva), c = trkCara(t, dnes, _trkView.obdobi), [s1, s2] = trkStatRadek(t, dnes);
  const lbl = c.datum ? `<span class="trk-datum" style="left:${(c.datum.x / 218 * 100).toFixed(1)}%">${c.datum.text}</span>` : '';
  return `<div class="trk-karta">
    <div class="trk-radek">
      <button type="button" class="trk-nazev" style="--trk:${b}" onclick="trkOtevri('${t.id}')" aria-label="Detail: ${_trkEsc(t.nazev)}">${_trkEsc(t.nazev)}</button>
      <div class="trk-cara">${lbl}<svg viewBox="0 0 218 56" preserveAspectRatio="none" role="img" aria-label="${_trkEsc(t.nazev)}: ${c.pocet}× za ${TRK_OBDOBI[_trkView.obdobi]}"><polyline points="${c.body}" fill="none" stroke="${b}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg></div>
      ${_trkKoule(t, dnes)}
    </div>
    <div class="trk-stat"><span>${s1}</span><span>${s2}</span></div>
    <button type="button" class="trk-detail-btn" style="--trk:${b}" onclick="trkOtevri('${t.id}')">📊 Kalendář, grafy a statistiky ›</button>
  </div>`;
}
function _trkSeznamHTML(dnes) {
  const ts = trackerySeznam();
  const obd = Object.keys(TRK_OBDOBI).map(k => `<button type="button" class="${+k === _trkView.obdobi ? 'akt' : ''}" onclick="trkObdobi(${k})">${TRK_OBDOBI[k]}</button>`).join('');
  const navrhy = TRK_NAVRHY.filter(n => !ts.some(t => t.nazev === n)).map(n => `<button type="button" class="trk-chip" onclick="trkNovy('${n}')">${n}</button>`).join('');
  if (!ts.length) return `<div class="trk-wrap">
    <div class="trk-hlava"><span>Tracker</span><button type="button" class="trk-btn" onclick="trkNovy()">+ Přidat</button></div>
    <div class="trk-karta trk-prazdno">
      <div class="trk-prazdno-t">Sleduj, jak často něco děláš</div>
      <div class="trk-pozn">Holič, pivo, běh, vitamíny… Klepneš na <b>Dnes</b> a na čáře vyroste výstupek. V detailu uvidíš kalendář, měsíční graf a statistiky.</div>
      <div class="trk-chips">${navrhy}</div>
    </div></div>`;
  return `<div class="trk-wrap">
    <div class="trk-hlava"><span>Tracker</span><button type="button" class="trk-btn" onclick="trkNovy()">+ Přidat</button></div>
    <div class="trk-obdobi" role="group" aria-label="Období">${obd}</div>
    ${ts.map(t => _trkRadek(t, dnes)).join('')}
    <div class="trk-pozn">Klepni na <b>Dnes</b> a zapíše se výstupek. Tlačítko <b>📊 Kalendář, grafy a statistiky</b> (nebo název) otevře detail: kalendář se zpětným doplněním dnů, graf po měsících, dny v týdnu.</div>
  </div>`;
}
function _trkDetailHTML(t, dnes) {
  const b = _trkBarva(t.barva), s = trkStat(t, dnes), pocet = t.rezim === 'pocet';
  const dl = (popis, hodnota, pod) => `<div class="trk-dl"><span>${popis}</span><b>${hodnota}</b><small>${pod || '&nbsp;'}</small></div>`;
  const rozdil = s.tentoMesic - s.minulyMesic;
  const dlazdice = [
    dl('Tento měsíc', s.tentoMesic + '×', s.minulyMesic || s.tentoMesic ? (rozdil > 0 ? '+' + rozdil : rozdil < 0 ? '−' + (-rozdil) : 'stejně jako') + ' proti min. měsíci' : ''),
    dl('Průměrný odstup', s.prumOdstup != null ? trkOdstupText(s.prumOdstup) : '—', 'za posledních 12 měsíců'),
    dl('Naposledy', s.naposledy ? trkPred(s.naposledy, dnes) : '—', s.predtim ? 'předtím ' + trkDatumRok(s.predtim, dnes) : ''),
    s.serie >= 2 ? dl('Série', s.serie + ' ' + trkDniSlovo(s.serie), 'dní po sobě') : dl('Nejdelší pauza', s.pauza ? s.pauza.dni + ' ' + trkDniSlovo(s.pauza.dni) : '—', s.pauza ? trkDatumKratce(s.pauza.od) + '–' + trkDatumRok(s.pauza.do, dnes) : '')
  ].join('');
  // kalendář
  const ym = _trkView.mesic || dnes.slice(0, 7), [y, m] = ym.split('-').map(Number);
  const maxN = Math.max(1, ...trkKalendar(t, ym).filter(Boolean).map(k => k.n));
  const kal = trkKalendar(t, ym).map(k => {
    if (!k) return '<span></span>';
    const bud = k.iso > dnes, vyb = _trkView.den === k.iso;
    const sila = k.n ? (pocet ? 0.35 + 0.65 * k.n / maxN : 0.55) : 0;
    const zn = k.n ? (pocet && k.n > 1 ? k.n + '×' : '●') : '';
    return `<button type="button" class="trk-den${k.iso === dnes ? ' dnes' : ''}${vyb ? ' vyb' : ''}${k.n ? ' ma' : ''}" ${bud ? 'disabled' : ''} style="--trk:${b};--sila:${sila.toFixed(2)}" aria-label="${k.d}. ${m}.: ${k.n ? k.n + '×' : 'bez záznamu'}" onclick="trkVyberDen('${k.iso}')">${k.d}<small>${zn}</small></button>`;
  }).join('');
  let editor = '<div class="trk-pozn">Klepnutím na den přidáš nebo ubereš záznam zpětně.</div>';
  if (_trkView.den) {
    const n = trkHodnota(t, _trkView.den), d = _trkView.den;
    editor = `<div class="trk-editor"><span>${trkDatumKratce(d)} ${trkZIso(d).getFullYear()}</span>${pocet
      ? `<button type="button" class="trk-btn" aria-label="Ubrat" ${n ? '' : 'disabled'} onclick="trkNastavDen('${t.id}','${d}',${n - 1})">−</button><b>${n}×</b><button type="button" class="trk-btn" aria-label="Přidat" onclick="trkNastavDen('${t.id}','${d}',${n + 1})">+</button>`
      : `<button type="button" class="trk-btn${n ? '' : ' hlavni'}" style="--trk:${b}" onclick="trkNastavDen('${t.id}','${d}',${n ? 0 : 1})">${n ? 'Zrušit záznam' : 'Zapsat tento den'}</button>`}</div>`;
  }
  // měsíční graf
  const mes = trkMesice(t, dnes, 12), maxM = Math.max(1, ...mes.map(x => x.n)), H = 110, top = 16;
  const sMes = mes.filter(x => x.n).length ? mes.reduce((a, x) => a + x.n, 0) / mes.length : 0;
  const sloupce = mes.map((x, i) => {
    const h = x.n ? Math.max(3, Math.round(x.n / maxM * H)) : 0, xx = 4 + i * 30;
    return `<rect x="${xx}" y="${top + H - h}" width="22" height="${h}" rx="4" fill="${b}" fill-opacity="${i === 11 ? 1 : 0.45}"/>`
      + (x.n ? `<text x="${xx + 11}" y="${top + H - h - 4}" text-anchor="middle" class="trk-svg-n">${x.n}</text>` : '')
      + `<text x="${xx + 11}" y="${top + H + 16}" text-anchor="middle" class="trk-svg-m">${x.zkr}</text>`;
  }).join('');
  const prumY = top + H - Math.round(sMes / maxM * H);
  // dny v týdnu
  const tyd = trkTyden(t, dnes), maxT = Math.max(1, ...tyd);
  const tydHTML = tyd.map((n, i) => `<div class="trk-tyd"><span>${_TRK_DNY[i]}</span><div><i style="width:${Math.round(n / maxT * 100)}%;background:${b}"></i></div><b>${n}×</b></div>`).join('');
  const nej = tyd.some(Boolean) ? tyd.map((n, i) => [n, i]).sort((a, c) => c[0] - a[0]).filter(x => x[0] && x[0] === Math.max(...tyd)).map(x => ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'][x[1]]) : [];

  return `<div class="trk-wrap">
    <div class="trk-hlava">
      <button type="button" class="trk-btn trk-ikona" aria-label="Zpět na přehled" onclick="trkZpet()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
      <span style="flex:1">${_trkEsc(t.nazev)}</span>
      <button type="button" class="trk-btn" onclick="trkUpravit('${t.id}')">Upravit</button>
    </div>
    <div class="trk-karta trk-dnes-box">
      ${_trkKoule(t, dnes, true)}
      <div class="trk-dnes-txt">${s.dnes ? `Dnes zapsáno <b>${pocet ? s.dnes + '×' : '✓'}</b>. ${pocet ? 'Další klepnutí přidá další.' : 'Dalším klepnutím záznam zrušíš.'}` : 'Dnes zatím nic. Klepni na kouli.'}
        ${s.dnes && pocet ? `<button type="button" class="trk-btn trk-odkaz" onclick="trkVratDnes('${t.id}')">Vrátit poslední</button>` : ''}</div>
    </div>
    <div class="trk-dlazdice">${dlazdice}</div>
    <div class="trk-karta">
      <div class="trk-kal-hlava">
        <button type="button" class="trk-btn trk-ikona" aria-label="Předchozí měsíc" onclick="trkMesic(-1)">‹</button>
        <b>${_TRK_MES[m - 1].charAt(0).toUpperCase() + _TRK_MES[m - 1].slice(1)} ${y}</b>
        <button type="button" class="trk-btn trk-ikona" aria-label="Další měsíc" ${ym >= dnes.slice(0, 7) ? 'disabled' : ''} onclick="trkMesic(1)">›</button>
      </div>
      <div class="trk-kal trk-kal-dny">${_TRK_DNY.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="trk-kal">${kal}</div>
      ${editor}
    </div>
    <div class="trk-karta">
      <div class="trk-nadpis">Výskyt po měsících</div>
      <div class="trk-pozn">Posledních 12 měsíců${sMes ? ' · průměr ' + trkCislo(sMes, 1) + '× měsíčně' : ''}</div>
      <svg class="trk-graf" viewBox="0 0 364 146" role="img" aria-label="Počet výskytů v posledních 12 měsících">
        ${sMes ? `<line x1="0" y1="${prumY}" x2="364" y2="${prumY}" class="trk-svg-prum"/>` : ''}${sloupce}
      </svg>
    </div>
    <div class="trk-karta">
      <div class="trk-nadpis">Podle dne v týdnu</div>
      ${tydHTML}
      ${nej.length ? `<div class="trk-pozn">Nejčastěji: ${nej.join(', ')}.</div>` : ''}
    </div>
  </div>`;
}
function _trkFormHTML() {
  const f = _trkView.form || {}, uprava = !!_trkView.id;
  const barvy = TRK_BARVY.map(([n, h]) => `<button type="button" role="radio" aria-checked="${f.barva === h}" aria-label="${n}" class="trk-barva${f.barva === h ? ' vyb' : ''}" style="--trk:${h}" onclick="trkFormBarva('${h}')"></button>`).join('');
  const rez = [['ano', 'Jen ano / ne'], ['pocet', 'Počet za den']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${f.rezim === k}" class="${f.rezim === k ? 'akt' : ''}" onclick="trkFormRezim('${k}')">${l}</button>`).join('');
  return `<div class="trk-wrap">
    <div class="trk-hlava"><span style="flex:1">${uprava ? 'Upravit tracker' : 'Nový tracker'}</span>
      <button type="button" class="trk-btn trk-ikona" aria-label="Zavřít" onclick="${uprava ? `trkOtevri('${_trkView.id}')` : 'trkZpet()'}">✕</button></div>
    <div class="trk-karta trk-form">
      <label>Název<input id="trkNazev" type="text" maxlength="40" value="${_trkEsc(f.nazev || '')}" placeholder="např. Holič, Pivo, Běh" onkeydown="if(event.key==='Enter')trkFormUloz()"></label>
      <div><span class="trk-lbl">Barva</span><div class="trk-barvy" role="radiogroup" aria-label="Barva">${barvy}</div></div>
      <div><span class="trk-lbl">Jak se počítá jeden den</span>
        <div class="trk-obdobi" role="radiogroup" aria-label="Počítání">${rez}</div>
        <div class="trk-pozn">${f.rezim === 'pocet' ? 'Každé klepnutí na Dnes přidá 1 a výstupek je vyšší. Hodí se třeba na pivo nebo kávu.' : 'Den buď ano, nebo ne. Druhé klepnutí v témže dni záznam zruší. Hodí se na holiče nebo běh.'}</div>
      </div>
    </div>
    <button type="button" class="trk-ulozit" style="--trk:${_trkBarva(f.barva)}" onclick="trkFormUloz()">${uprava ? 'Uložit změny' : 'Vytvořit tracker'}</button>
    ${uprava ? `<button type="button" class="trk-btn trk-smazat" onclick="trkSmazat('${_trkView.id}')">Smazat tracker</button>` : ''}
  </div>`;
}
function renderTrackerPage() {
  const el = document.getElementById('trackerContent'); if (!el) return;
  if (_trackery === null) {
    el.innerHTML = '<div class="empty"><div class="ei">📍</div><div class="et">Načítám…</div></div>';
    loadTrackery().then(() => { if (_trackery !== null) renderTrackerPage(); });   // bez přihlášení zůstane null → žádná smyčka (viz v12.46)
    return;
  }
  const dnes = trkDnes();
  if (_trkView.v === 'form') { el.innerHTML = _trkFormHTML(); return; }
  const t = _trkView.v === 'detail' && _trackery[_trkView.id];
  el.innerHTML = t ? _trkDetailHTML(t, dnes) : _trkSeznamHTML(dnes);
  if (_trkView.v === 'detail' && !t) _trkView.v = 'seznam';
  _trkView.puls = null;
}

Object.assign(window, { renderTrackerPage, loadTrackery, trkKlikDnes, trkVratDnes, trkOtevri, trkZpet, trkObdobi, trkMesic, trkVyberDen,
  trkNastavDen, trkNovy, trkUpravit, trkFormBarva, trkFormRezim, trkFormUloz, trkSmazat });
