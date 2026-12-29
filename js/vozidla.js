// FinanceFlow · v13.30 · vozidla.js · 2026-12-29
// ══════════════════════════════════════════════════════
//  S24 (E1, Milan): VOZIDLA A TANKOVÁNÍ
//  cesta: Majetek → 🚗 Vozidla  ·  formulář transakce → Auto › Palivo → ⛽ Tankování
//
//  PRINCIP: měření je VLASTNOST transakce, ne nová transakce. Tankování zůstává
//  jednou transakcí v Auto › Palivo (peníze = její částka, nic se nesčítá
//  dvakrát) a nese navíc t.tank = {vozidloId, litry, tachometr, palivo,
//  cenaStojan?, plna?}. Litry a km jsou samostatná metrika.
//
//  Slevové kupony (Milan): cena za litr se NEPOČÍTÁ z částky. Zvlášť „cena
//  u stojanu" (nepovinná) a „zaplaceno" (částka transakce) → ušetřeno na kuponech.
//  Bez plné nádrže: spotřeba KLOUZAVĚ = litry mezi prvním a posledním stavem
//  tachometru / ujeté km. „Plná nádrž" je jen nepovinné zpřesnění.
//
//  Vozidla: users/{uid}/vozidla/{id} (vlastní uzel jako categoryMappings –
//  nemusí se registrovat v diff-write, pravidla kryje kaskáda users/$uid).
// ══════════════════════════════════════════════════════

const VOZ_TYPY = { auto: '🚗 Auto', motorka: '🏍️ Motorka', dodavka: '🚐 Dodávka', elektro: '🔌 Elektroauto', jine: '🛞 Jiné' };
const VOZ_PALIVA = { benzin: 'Benzín', nafta: 'Nafta', lpg: 'LPG', cng: 'CNG', elektrina: 'Elektřina (kWh)', jine: 'Jiné' };
const _VOZ_URL = uid => `https://financeflow-a249c-default-rtdb.europe-west1.firebasedatabase.app/users/${uid}/vozidla`;

let _vozidla = null;            // {id: {id, nazev, typ, palivo, kdy}}
let _tankForm = null;           // stav bloku ⛽ ve formuláři transakce

// ── úložiště vozidel ──
async function loadVozidla(vynutit) {
  if (_vozidla !== null && !vynutit) return _vozidla;
  if (typeof _isLocalMode !== 'undefined' && _isLocalMode) {
    try { _vozidla = JSON.parse(localStorage.getItem('ff_vozidla') || '{}') || {}; } catch (e) { _vozidla = {}; }
    return _vozidla;
  }
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if (!uid || !t) return _vozidla || {};
    const r = await fetch(`${_VOZ_URL(uid)}.json?auth=${t}`);
    _vozidla = (r.ok ? await r.json() : null) || {};
  } catch (e) { _vozidla = _vozidla || {}; }
  return _vozidla;
}
async function _vozUloz(id, v) {
  _vozidla = _vozidla || {};
  if (v) _vozidla[id] = v; else delete _vozidla[id];
  if (typeof _isLocalMode !== 'undefined' && _isLocalMode) {
    try { localStorage.setItem('ff_vozidla', JSON.stringify(_vozidla)); } catch (e) {} return true;
  }
  try {
    const uid = window._currentUser?.uid; const t = await window._currentUser?.getIdToken?.();
    if (!uid || !t) return false;
    const r = await fetch(`${_VOZ_URL(uid)}/${id}.json?auth=${t}`, v
      ? { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }
      : { method: 'DELETE' });
    return r.ok;
  } catch (e) { return false; }
}
function vozidlaSeznam() {
  return Object.values(_vozidla || {}).filter(v => v && v.id).sort((a, b) => (a.kdy || 0) - (b.kdy || 0));
}
const _vozIkona = v => (VOZ_TYPY[v && v.typ] || '🚗').split(' ')[0];
const _vozEsc = s => (typeof escHtml === 'function') ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const _vozCislo = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.').replace(/\s/g, '')); return isFinite(n) ? n : null; };

// ── rozpoznání tankovací transakce ──
//  Kategorie Auto (výchozí cat11 nebo název) + podkategorie palivo/benzín/nafta/nabíjení.
function tankJeKategorie(catId, sub, D) {
  D = D || (typeof getData === 'function' ? getData() : { categories: [] });
  const c = (D.categories || []).find(x => x.id === catId);
  if (!c) return false;
  const auto = c.id === 'cat11' || /auto|vozidl|motork/i.test(c.name || '');
  return auto && /paliv|benz|naft|lpg|cng|nabíj|nabij|tank/i.test(sub || '');
}

//  Z poznámky „20l 83448", „32,5 l N95 83 448 km", „38,90 Kč/l" vytáhne údaje.
//  Tachometr = celé číslo o 4–7 cifrách (i s mezerou po tisících), které není litrů.
function tankZPoznamky(text) {
  const s = String(text || '').toLowerCase().replace(/\u00a0/g, ' ');
  const out = {};
  const ml = s.match(/(\d+(?:[.,]\d+)?)\s*(?:l|lt|litr\w*)(?![a-z])/);
  if (ml) out.litry = _vozCislo(ml[1]);
  const mc = s.match(/(\d+[.,]\d{1,2})\s*(?:kč|kc|,-)?\s*\/\s*l/);
  if (mc) out.cenaStojan = _vozCislo(mc[1]);
  let bez = s;
  if (ml) bez = bez.replace(ml[0], ' ');
  if (mc) bez = bez.replace(mc[0], ' ');
  const mt = bez.match(/(?:^|[^\d.,])(\d{1,3}(?:\s\d{3})+|\d{4,7})\s*(?:km)?(?![\d.,])/);
  if (mt) { const n = parseInt(mt[1].replace(/\s/g, ''), 10); if (n >= 1000 && n < 10000000) out.tachometr = n; }
  if (/\bn(?:atural)?\s?9[58]\b|\bbenz|\bba\s?9[58]\b|\bsuper\b/.test(s)) out.palivo = 'benzin';
  else if (/\bnaft|\bdiesel|\bdiz|\bd\s?miles/.test(s)) out.palivo = 'nafta';
  else if (/\blpg\b/.test(s)) out.palivo = 'lpg';
  else if (/\bcng\b/.test(s)) out.palivo = 'cng';
  else if (/\bkwh\b/.test(s)) out.palivo = 'elektrina';
  if (/pln[áa]\s*n[áa]dr|full/.test(s)) out.plna = true;
  return out;
}

//  Normalizace uložených dat tankování (null = nic k uložení).
function tankNormalizuj(f) {
  if (!f) return null;
  const litry = _vozCislo(f.litry), tach = _vozCislo(f.tachometr), cena = _vozCislo(f.cenaStojan);
  if (!(litry > 0) && !(tach > 0)) return null;
  const o = { vozidloId: String(f.vozidloId || '') };
  if (litry > 0) o.litry = Math.round(litry * 100) / 100;
  if (tach > 0) o.tachometr = Math.round(tach);
  if (cena > 0) o.cenaStojan = Math.round(cena * 100) / 100;
  if (f.palivo && VOZ_PALIVA[f.palivo]) o.palivo = f.palivo;
  if (f.plna) o.plna = true;
  //  v11.88: z účtenky – zaplaceno jen za palivo (účtenka může mít i kávu) a příznak původu
  const kc = _vozCislo(f.kc); if (kc > 0) o.kc = Math.round(kc * 100) / 100;
  if (f.zUctenky) o.zUctenky = true;
  return o;
}

// ── výpočty (čisté funkce, testuje tools/smoke_vozidla.js) ──
//  zaznamy = [{datum, zaplaceno, litry?, tachometr?, cenaStojan?, plna?}]
//
//  v13.13 (S31, Milan – TODO-417, TODO-390): POČÁTEK SLEDOVÁNÍ
//   • Nové nebo nově koupené vozidlo: počátek = datum koupě + stav tachometru (vozidlo.pocatek), bez
//     ceny za tankování. Najeto, Cena za km i Spotřeba se počítají od něj – všechna tankování po koupi.
//   • Starší vozidlo bez zadaného počátku: počátek = PRVNÍ tankování se stavem tachometru. Jeho cena jde
//     jen do „Zaplaceno celkem“ (pokrylo km před začátkem sledování), Cena za km a Spotřeba začínají
//     od druhého tankování (metoda plná–plná, jak to Milan vedl v Excelu).
//   • Čistý náklad Kč/km má stejný základ jako Cena za km (dřív dělil i počáteční tankování a všechny
//     příspěvky – TODO-390).
//  pocatek = {datum, tachometr} nebo null; vrací i kcUsek (Kč na úseku Ceny za km) a startDatum.
function _tankSPocatkem(zaznamy, pocatek) {
  const z = (zaznamy || []).filter(x => x && (x.litry > 0 || x.tachometr > 0));
  const pt = pocatek && _vozCislo(pocatek.tachometr);
  if (pt > 0) z.push({ id: '_pocatek', datum: String(pocatek.datum || ''), zaplaceno: 0, litry: 0, tachometr: Math.round(pt), pocatek: true });
  //  počátek je vždy první (i když má tankování ze stejného dne)
  return z.sort((a, b) => (a.datum || '').localeCompare(b.datum || '') || (b.pocatek ? 1 : 0) - (a.pocatek ? 1 : 0) || (a.tachometr || 0) - (b.tachometr || 0));
}
function tankStatistiky(zaznamy, pocatek) {
  const z = _tankSPocatkem(zaznamy, pocatek);
  const litryCelkem = z.reduce((a, x) => a + (x.litry || 0), 0);
  const kcCelkem = z.reduce((a, x) => a + (x.zaplaceno || 0), 0);
  const sLitry = z.filter(x => x.litry > 0);
  const kcZaLitry = sLitry.reduce((a, x) => a + (x.zaplaceno || 0), 0);
  const cenaEfektivni = litryCelkem > 0 ? kcZaLitry / litryCelkem : null;
  //  Ušetřeno na kuponech: jen tam, kde je vyplněná cena u stojanu.
  const usetreno = z.reduce((a, x) => a + ((x.cenaStojan > 0 && x.litry > 0) ? Math.max(0, x.litry * x.cenaStojan - (x.zaplaceno || 0)) : 0), 0);
  //  Klouzavá spotřeba: litry natankované PO prvním stavu tachometru až do
  //  posledního (první tankování pokrylo km před prvním zápisem).
  const sTach = z.filter(x => x.tachometr > 0);
  let km = null, spotreba = null, cenaZaKm = null, spolehliva = false, kcUsek = null;
  const startDatum = sTach.length ? sTach[0].datum || '' : '';
  const odKoupe = !!(sTach.length && sTach[0].pocatek);
  if (sTach.length >= 2) {
    const prvni = sTach[0], posl = sTach[sTach.length - 1];
    km = posl.tachometr - prvni.tachometr;
    if (km > 0) {
      const iP = z.indexOf(prvni), iK = z.indexOf(posl);
      const usek = z.slice(iP + 1, iK + 1);
      const l = usek.reduce((a, x) => a + (x.litry || 0), 0);
      const kc = usek.reduce((a, x) => a + (x.zaplaceno || 0), 0);
      if (l > 0) spotreba = l / km * 100;
      cenaZaKm = kc / km; kcUsek = kc;
      spolehliva = usek.filter(x => x.litry > 0).length >= 3 || !!(prvni.plna && posl.plna);
    } else km = null;
  }
  const mesice = {};
  z.forEach(x => {
    if (x.pocatek) return;
    const m = (x.datum || '').slice(0, 7); if (!m) return;
    const o = mesice[m] || (mesice[m] = { mesic: m, litry: 0, kc: 0, pocet: 0 });
    o.litry += x.litry || 0; o.kc += x.zaplaceno || 0; o.pocet++;
  });
  return {
    pocet: z.filter(x => !x.pocatek).length, litryCelkem, kcCelkem, cenaEfektivni, usetreno, km, spotreba, cenaZaKm, spolehliva,
    kcUsek, startDatum, odKoupe,
    posledniTachometr: sTach.length ? sTach[sTach.length - 1].tachometr : null,
    mesice: Object.values(mesice).sort((a, b) => a.mesic.localeCompare(b.mesic)),
    zaznamy: z.filter(x => !x.pocatek),
  };
}
window.tankStatistiky = tankStatistiky;
//  v13.13: počátek vozidla {datum, tachometr} z vozidla (nebo null)
function vozPocatek(v) {
  const t = v && v.pocatek && _vozCislo(v.pocatek.tachometr);
  return t > 0 ? { datum: String(v.pocatek.datum || ''), tachometr: Math.round(t) } : null;
}
//  v13.13: čistý náklad na km na stejném základu jako Cena za km – jen příspěvky od počátku sledování
function vozCistyKm(st, prispevky) {
  if (!st || !(st.km > 0) || st.kcUsek == null) return null;
  const pr = (prispevky || []).filter(p => p && (!st.startDatum || String(p.datum || '') >= st.startDatum))
    .reduce((a, p) => a + (p.castka || 0), 0);
  return (st.kcUsek - pr) / st.km;
}
Object.assign(window, { vozPocatek, vozCistyKm });

//  Záznamy tankování z transakcí (volitelně pro jedno vozidlo).
function tankZaznamy(D, vozidloId) {
  D = D || getData();
  return (D.transactions || []).filter(t => t && t.tank && t.type === 'expense'
      && (vozidloId == null || (t.tank.vozidloId || '') === vozidloId))
    .map(t => ({ id: t.id, datum: t.date || '', zaplaceno: t.tank.kc > 0 ? t.tank.kc : ((typeof txCZK === 'function') ? txCZK(t, D) : (parseFloat(t.amount || t.amt) || 0)),
      litry: t.tank.litry || 0, tachometr: t.tank.tachometr || 0, cenaStojan: t.tank.cenaStojan || 0, plna: !!t.tank.plna,
      palivo: t.tank.palivo || '', nazev: t.name || '' }));
}
window.tankZaznamy = tankZaznamy;

// ══════════════════════════════════════════════════════
//  v11.88 (Milan): TANKOVÁNÍ Z NASKENOVANÉ ÚČTENKY
//  „Transakci jsem musel zapsat ručně, jinak by se nezobrazila v tankování – ze skenu účtenky se data
//  nepropsala (a na účtence je vidět i sleva za kupony). Chci elegantní řešení.“
//  Položka paliva z účtenky (EVO 95 · 22,27 l · 988,40 Kč · sleva 3 Kč) se zapíše jako t.tank na
//  TRANSAKCI ÚČTENKY: litry, zaplaceno jen za palivo (kc – káva se nepočítá), cena u stojanu =
//  (zaplaceno + sleva) ÷ litry → „ušetřeno na kuponech“ = sleva z účtenky. Doplníš jen vozidlo a tachometr.
// ══════════════════════════════════════════════════════
const TANK_PALIVO_RE = /natural|\bba\s?9[58]\b|\bn\s?9[58]\b|\bevo\b|diesel|\bnafta|benz[ií]n|\blpg\b|\bcng\b|verva|efecta|maxx|\bsuper\b|\bmiles\b|motorov|\b9[58]\b|\bpb\s?9/i;
const TANK_NE_RE = /adblue|ostřik|ostrik|kapalin|olej|myt[íi]|kafe|káva|kava|latte|hot ?dog/i;
//  v12.05 (Milan: „v tankování jsou zmatky… ceny za litr nejsou reálné“ – 6 l za 2,50 Kč/l, 4 l za
//  3,90 Kč/l): dřív stačila jednotka „l“ – za palivo se tak nabídla i voda nebo mléko z běžné účtenky.
//  Nově musí název vypadat jako palivo A cena za litr musí být reálná (15–90 Kč/l).
const TANK_PALIVO_SILNE_RE = /\b(evo|verva|efecta|maxx|miles|diesel|nafta|motorov\w*|benz[ií]n|lpg|cng|super\s*plus)\b|\b(natural|ba|n|pb)\s?9[58]\b/i;
function _tankKc(it) { if (typeof lineAmt === 'function') return lineAmt(it); return it.lineTotal != null ? (parseFloat(it.lineTotal) || 0) : (parseFloat(it.price) || 0) * (parseFloat(it.qty) || 1); }
function tankJePalivo(it) {
  if (!it || !it.name || TANK_NE_RE.test(it.name) || !TANK_PALIVO_SILNE_RE.test(it.name)) return false;
  const l = parseFloat(it.qty) || 0, kc = _tankKc(it);
  if (!(l >= 1) || !(kc > 0)) return false;
  const zaL = (kc + Math.abs(parseFloat(it.discount) || 0)) / l;
  return zaL >= 15 && zaL <= 90;
}
window.tankJePalivo = tankJePalivo;
function tankZUctenky(r) {
  if (!r || !Array.isArray(r.items)) return null;
  const kc = _tankKc;
  const kand = r.items.filter(tankJePalivo).sort((a, b) => kc(b) - kc(a));
  const it = kand[0]; if (!it) return null;
  const litry = parseFloat(it.qty) || 0, zapl = kc(it), sleva = Math.abs(parseFloat(it.discount) || 0);
  const n = String(it.name);
  const palivo = /diesel|nafta|\bd\b|miles\s*d/i.test(n) ? 'nafta' : /lpg/i.test(n) ? 'lpg' : /cng/i.test(n) ? 'cng' : 'benzin';
  return { nazev: n, litry: Math.round(litry * 100) / 100, kc: Math.round(zapl * 100) / 100, sleva: Math.round(sleva * 100) / 100,
    cenaStojan: Math.round((zapl + sleva) / litry * 100) / 100, palivo };
}
window.tankZUctenky = tankZUctenky;
//  Transakce účtenek s palivem, které ještě tankování nemají (posledních 365 dní).
function tankUctenkyBez(D) {
  D = D || getData();
  if (typeof dupUctenkaPro !== 'function') return [];
  const od = (typeof ffDatum === 'function' ? ffDatum(new Date(Date.now() - 365 * 864e5)) : new Date(new Date(Date.now() - 365 * 864e5)).toISOString().slice(0, 10));   // v12.30: místní datum
  return (D.transactions || []).filter(t => t && t.type === 'expense' && !t.tank && !t.rcptCast && (t.date || '') >= od && (t.receiptAddedAt || t.receiptStore || String(t.note || '').startsWith('📸')))
    .map(t => { const u = dupUctenkaPro(t); const p = u && tankZUctenky(u.r); return p ? { t, r: u.r, p } : null; }).filter(Boolean)
    .sort((a, b) => (b.t.date || '').localeCompare(a.t.date || ''));
}
window.tankUctenkyBez = tankUctenkyBez;
//  Zapíše tankování na transakci účtenky (vozidlo + tachometr z formuláře na stránce Vozidla).
function tankZUctenkyUloz(txId) {
  const D = (typeof S !== 'undefined') ? S : getData();
  const t = (D.transactions || []).find(x => x.id == txId); if (!t || typeof dupUctenkaPro !== 'function') return;
  const u = dupUctenkaPro(t), p = u && tankZUctenky(u.r); if (!p) return;
  const vid = document.getElementById('tuVoz_' + txId)?.value || '';
  const tach = _vozCislo(document.getElementById('tuTach_' + txId)?.value);
  if (!tankTachometrOk(D, vid, t.date, tach, txId)) return;   // v12.05
  t.tank = tankNormalizuj({ vozidloId: vid, litry: p.litry, tachometr: tach, cenaStojan: p.sleva > 0 ? p.cenaStojan : null, palivo: p.palivo, kc: p.kc, zUctenky: true });
  if (vid) { try { localStorage.setItem('ff_vozidloPosl', vid); } catch (e) {} }
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast(`⛽ Tankování z účtenky zapsáno · ${_vozDes(p.litry, 2)} l`);
  renderVozidlaPage();
}
window.tankZUctenkyUloz = tankZUctenkyUloz;
//  v12.05 (Milan: „podařilo se mi uložit paliva bez zapsaného tachometru – chyběla kontrola“):
//  bez tachometru se zeptá (spotřeba se pak nespočítá), nižší stav než u dřívějšího tankování
//  téhož vozidla nepustí (překlep).
function tankTachometrOk(D, vozidloId, datum, tach, bezId) {
  if (!(tach > 0)) return typeof confirm !== 'function' || confirm('Tachometr není vyplněný – bez něj se u tohoto tankování nespočítá ujeté km ani spotřeba.\n\nOK = zapsat bez tachometru · Zrušit = doplnit');
  const dr = tankZaznamy(D, vozidloId || '').filter(x => x.id != bezId && x.tachometr > 0);
  const pred = dr.filter(x => (x.datum || '') <= (datum || '')).reduce((a, x) => Math.max(a, x.tachometr), 0);
  const po = dr.filter(x => (x.datum || '') > (datum || '')).reduce((a, x) => Math.min(a, x.tachometr), Infinity);
  if (pred && tach < pred) { if (typeof alert === 'function') alert(`Tachometr ${tach.toLocaleString('cs-CZ')} km je nižší než u dřívějšího tankování (${pred.toLocaleString('cs-CZ')} km). Zkontroluj ho, prosím.`); return false; }
  if (po !== Infinity && tach > po) { if (typeof alert === 'function') alert(`Tachometr ${tach.toLocaleString('cs-CZ')} km je vyšší než u pozdějšího tankování (${po.toLocaleString('cs-CZ')} km). Zkontroluj ho, prosím.`); return false; }
  return true;
}
window.tankTachometrOk = tankTachometrOk;
//  v12.05 (Milan: „a nyní už nejde dát upravit/editovat“): úprava záznamu přímo v tabulce
//  Tankování (Detail vozidla) – tachometr, litry, zaplaceno, cena u stojanu, plná nádrž.
//  „Odebrat z tankování“ smaže jen údaje o tankování, transakce i účtenka zůstanou.
let _tankUpravId = null;
function tankUpravit(txId) { _tankUpravId = (_tankUpravId == txId) ? null : txId; vozidloDetail(_vozDetailId); }
function tankUpravUloz(txId) {
  const D = (typeof S !== 'undefined') ? S : getData();
  const t = (D.transactions || []).find(x => x.id == txId); if (!t || !t.tank) return;
  const g = id => document.getElementById(id + '_' + txId);
  const tach = _vozCislo(g('tuETach')?.value), litry = _vozCislo(g('tuELitry')?.value), kc = _vozCislo(g('tuEKc')?.value), cena = _vozCislo(g('tuEStojan')?.value);
  if (!(litry > 0)) { if (typeof alert === 'function') alert('Vyplň natankované litry.'); return; }
  if (!tankTachometrOk(D, t.tank.vozidloId || '', t.date, tach, txId)) return;
  const n = tankNormalizuj(Object.assign({}, t.tank, { litry, tachometr: tach, kc: kc > 0 ? kc : t.tank.kc, cenaStojan: cena, plna: !!g('tuEPlna')?.checked }));
  if (!n) return;
  if (!(tach > 0)) delete n.tachometr;
  t.tank = n; _tankUpravId = null;
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('⛽ Tankování upraveno');
  vozidloDetail(_vozDetailId); if (typeof renderVozidlaPage === 'function') renderVozidlaPage();
}
function tankOdeber(txId) {
  const D = (typeof S !== 'undefined') ? S : getData();
  const t = (D.transactions || []).find(x => x.id == txId); if (!t || !t.tank) return;
  if (typeof confirm === 'function' && !confirm('Odebrat tento záznam z tankování?\n\nSmažou se jen údaje o tankování (litry, tachometr). Transakce i účtenka zůstanou.')) return;
  delete t.tank; _tankUpravId = null;
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('⛽ Odebráno z tankování');
  vozidloDetail(_vozDetailId); if (typeof renderVozidlaPage === 'function') renderVozidlaPage();
}
Object.assign(window, { tankUpravit, tankUpravUloz, tankOdeber });
function _tankUctenkyHTML(D) {
  const L = tankUctenkyBez(D); if (!L.length) return '';
  const voz = vozidlaSeznam();
  let posl = ''; try { posl = localStorage.getItem('ff_vozidloPosl') || ''; } catch (e) {}
  const vych = voz.some(v => v.id === posl) ? posl : (voz.length ? voz[voz.length - 1].id : '');
  return `<div class="card" style="margin-bottom:12px;border:1px solid rgba(96,165,250,.4)"><div class="card-body">
    <div style="font-weight:800;color:var(--text);margin-bottom:4px">📷 Účtenky z benzínky → tankování (${L.length})</div>
    <div style="font-size:.74rem;color:#a8aec8;line-height:1.5;margin-bottom:8px">Litry, cenu za palivo i slevu na kupony aplikace vzala z účtenky. Doplň vozidlo a tachometr (nepovinné) – tankování se zapíše k transakci účtenky, ruční transakci nepotřebuješ.</div>
    ${L.map(({ t, r, p }) => `<div style="border-top:1px solid var(--border);padding:8px 0">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:.8rem"><span><b>${_vozEsc((t.date || '').split('-').reverse().join('. '))}</b> · ${_vozEsc(r.store || t.name || '')}</span>
        <span>${_vozEsc(p.nazev)} · <b>${_vozDes(p.litry, 2)} l</b> · ${_vozKc(p.kc)}${p.sleva > 0 ? ` <span style="color:var(--income)">· sleva ${_vozKc(p.sleva)}</span>` : ''}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-top:6px;align-items:center">
        ${voz.length ? `<select class="fi" id="tuVoz_${_vozEsc(t.id)}" style="font-size:.8rem">${voz.map(v => `<option value="${_vozEsc(v.id)}"${v.id === vych ? ' selected' : ''}>${_vozEsc(_vozIkona(v) + ' ' + v.nazev)}</option>`).join('')}</select>` : '<span style="font-size:.72rem;color:#a8aec8">bez vozidla</span>'}
        <input class="fi" id="tuTach_${_vozEsc(t.id)}" inputmode="numeric" placeholder="tachometr km" style="font-size:.8rem">
        <button class="btn btn-sm btn-primary" onclick="tankZUctenkyUloz('${_vozEsc(t.id)}')">⛽ Zapsat</button></div>
    </div>`).join('')}
  </div></div>`;
}

// ── blok ⛽ ve formuláři transakce ──
//  Volá renderSubPicker (debts.js) po každé změně kategorie/podkategorie
//  a editTx / otevření nového formuláře přes tankNaplnFormular().
function tankNaplnFormular(tank) {
  _tankForm = tank ? Object.assign({}, tank) : null;
  _tankForm && (_tankForm._z = true);   // z uložené transakce – nepřepisovat z poznámky
}
function tankObnov() {
  const el = document.getElementById('txTankBlock'); if (!el) return;
  const catId = (typeof selCatId !== 'undefined') ? selCatId : '';
  const sub = (document.getElementById('customSubInput')?.value || '').trim() || ((typeof selSub !== 'undefined') ? selSub : '');
  const typ = (typeof curTxType !== 'undefined') ? curTxType : 'expense';
  //  S24 (v11.17): u PŘÍJMU s podkategorií „Příspěvek na cestu" stejné místo ukáže výběr vozidla.
  if (typ === 'income' && PRISP_RE.test(sub)) { prispObnov(el); return; }
  if (typ !== 'expense' || !tankJeKategorie(catId, sub)) { el.style.display = 'none'; el.innerHTML = ''; return; }
  if (_vozidla === null) { loadVozidla().then(() => { if (_vozidla !== null) tankObnov(); }); }   // v12.46: bez přihlášení se nenačte nic → nevolat znovu (jinak nekonečná smyčka a zamrzlá stránka)
  const voz = vozidlaSeznam();
  if (!_tankForm) {
    _tankForm = {};
    //  Předvyplnění z poznámky („20l 83448") – nový zápis, ať nemusíš psát dvakrát.
    const p = tankZPoznamky(document.getElementById('txNote')?.value || '');
    Object.assign(_tankForm, p);
  }
  if (!_tankForm.vozidloId && voz.length) {
    let posl = ''; try { posl = localStorage.getItem('ff_vozidloPosl') || ''; } catch (e) {}
    _tankForm.vozidloId = voz.some(v => v.id === posl) ? posl : voz[voz.length - 1].id;
  }
  const vv = voz.find(v => v.id === _tankForm.vozidloId);
  if (!_tankForm.palivo && vv && vv.palivo) _tankForm.palivo = vv.palivo;
  const jed = _tankForm.palivo === 'elektrina' ? 'kWh' : 'l';
  const f = _tankForm;
  const inp = (id, pole, ph, extra) => `<input class="fi" id="${id}" inputmode="decimal" placeholder="${ph}" value="${f[pole] != null ? _vozEsc(f[pole]) : ''}"
      oninput="tankPole('${pole}',this.value)" style="font-size:.82rem" ${extra || ''}>`;
  el.style.display = 'block';
  el.innerHTML = `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <div style="font-weight:700;font-size:.82rem;color:var(--text)">⛽ Tankování <span style="font-weight:400;color:#a8aec8;font-size:.7rem">· nepovinné</span></div>
      <button type="button" onclick="vozidlaSprava()" style="background:none;border:none;color:#60a5fa;font-size:.72rem;cursor:pointer">🚗 Vozidla</button>
    </div>
    ${voz.length ? `<select class="fi" style="font-size:.82rem;margin-bottom:8px" onchange="tankPole('vozidloId',this.value)">
        ${voz.map(v => `<option value="${_vozEsc(v.id)}"${v.id === f.vozidloId ? ' selected' : ''}>${_vozEsc(_vozIkona(v) + ' ' + v.nazev)}</option>`).join('')}
      </select>` : `<div style="font-size:.74rem;color:#a8aec8;margin-bottom:8px">Zatím nemáš žádné vozidlo. <a href="#" onclick="vozidlaSprava();return false" style="color:#60a5fa">Přidat vozidlo</a> – údaje se uloží i bez něj.</div>`}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Natankováno (${jed})</div>${inp('tankLitry', 'litry', '20')}</div>
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Stav tachometru (km)</div>${inp('tankTach', 'tachometr', '83448')}</div>
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Cena u stojanu (Kč/${jed})</div>${inp('tankCena', 'cenaStojan', 'nepovinné')}</div>
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Palivo</div>
        <select class="fi" style="font-size:.82rem" onchange="tankPole('palivo',this.value)">
          <option value="">—</option>${Object.entries(VOZ_PALIVA).map(([k, n]) => `<option value="${k}"${f.palivo === k ? ' selected' : ''}>${n}</option>`).join('')}
        </select></div>
    </div>
    ${(() => { const p = _tankUctenkaFormulare(); return p ? `<button type="button" class="btn btn-sm" style="margin-top:8px;font-size:.74rem" onclick="tankDoplnZUctenky()">📷 Doplnit z účtenky: ${_vozDes(p.litry, 2)} l · ${_vozKc(p.kc)}${p.sleva > 0 ? ' · sleva ' + _vozKc(p.sleva) : ''}</button>` : ''; })()}
    <label style="display:flex;align-items:center;gap:6px;font-size:.74rem;color:#a8aec8;margin-top:8px;cursor:pointer">
      <input type="checkbox" ${f.plna ? 'checked' : ''} onchange="tankPole('plna',this.checked)"> Plná nádrž (zpřesní spotřebu, není nutné)</label>
    <div id="tankInfo" style="font-size:.7rem;color:#a8aec8;margin-top:6px">${tankInfoText()}</div>
  </div>`;
}
//  Upravovaná transakce je z účtenky s palivem → nabídnout doplnění bloku ⛽ z účtenky.
function _tankUctenkaFormulare() {
  const eid = typeof document !== 'undefined' && document.getElementById('editTxId')?.value; if (!eid || typeof dupUctenkaPro !== 'function') return null;
  const t = ((typeof getData === 'function' ? getData() : S).transactions || []).find(x => x.id == eid); if (!t) return null;
  const u = dupUctenkaPro(t); return u ? tankZUctenky(u.r) : null;
}
function tankDoplnZUctenky() {
  const p = _tankUctenkaFormulare(); if (!p) return;
  _tankForm = Object.assign(_tankForm || {}, { litry: p.litry, kc: p.kc, palivo: p.palivo, zUctenky: true }, p.sleva > 0 ? { cenaStojan: p.cenaStojan } : {});
  tankObnov();
}
window.tankDoplnZUctenky = tankDoplnZUctenky;
function tankPole(pole, hodnota) {
  _tankForm = _tankForm || {};
  _tankForm[pole] = hodnota;
  if (pole === 'vozidloId') {
    try { localStorage.setItem('ff_vozidloPosl', hodnota); } catch (e) {}
    const v = vozidlaSeznam().find(x => x.id === hodnota);
    if (v && v.palivo) _tankForm.palivo = v.palivo;
    tankObnov(); return;
  }
  if (pole === 'palivo') { tankObnov(); return; }
  const i = document.getElementById('tankInfo'); if (i) i.innerHTML = tankInfoText();
}
//  Průběžná nápověda: efektivní cena za litr, ušetřeno, ujeto od minula.
function tankInfoText() {
  const f = _tankForm || {};
  const amt = _vozCislo(f.kc) > 0 ? _vozCislo(f.kc) : _vozCislo(document.getElementById('txAmt')?.value);   // v11.88: z účtenky jen palivo
  const l = _vozCislo(f.litry), c = _vozCislo(f.cenaStojan), t = _vozCislo(f.tachometr);
  const b = [];
  if (amt > 0 && l > 0) b.push('zaplaceno ' + (amt / l).toFixed(2).replace('.', ',') + ' Kč/' + (f.palivo === 'elektrina' ? 'kWh' : 'l'));
  if (amt > 0 && l > 0 && c > 0 && l * c > amt) b.push('<span style="color:var(--income)">ušetřeno ' + Math.round(l * c - amt) + ' Kč</span>');
  if (t > 0 && f.vozidloId) {
    const eid = document.getElementById('editTxId')?.value || '';
    const pred = tankZaznamy(null, f.vozidloId).filter(x => x.tachometr > 0 && x.id != eid && x.tachometr < t)
      .sort((a, b2) => b2.tachometr - a.tachometr)[0];
    if (pred) b.push('ujeto ' + (t - pred.tachometr).toLocaleString('cs-CZ') + ' km od minula');
  }
  return b.join(' · ');
}
//  Pro saveTx (debts.js): data k uložení, nebo null.
function tankZFormulare(catId, sub) {
  if (!tankJeKategorie(catId, sub)) return null;
  const o = tankNormalizuj(_tankForm);
  if (o && o.vozidloId) { try { localStorage.setItem('ff_vozidloPosl', o.vozidloId); } catch (e) {} }
  return o;
}
Object.assign(window, { tankObnov, tankPole, tankNaplnFormular, tankZFormulare, tankJeKategorie, tankZPoznamky, tankNormalizuj });

// ── správa vozidel (okno) ──
function vozidlaSprava() {
  let o = document.getElementById('vozOkno');
  if (!o) {
    o = document.createElement('div'); o.id = 'vozOkno';
    o.style.cssText = 'position:fixed;inset:0;z-index:10060;background:rgba(8,10,20,.85);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px';
    o.addEventListener('click', e => { if (e.target === o) vozidlaZavri(); });
    document.body.appendChild(o);
  }
  loadVozidla().then(() => {
    const voz = vozidlaSeznam();
    o.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:440px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <div style="font-weight:800;font-size:1rem;color:var(--text)">🚗 Moje vozidla</div>
        <button onclick="vozidlaZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
      ${voz.length ? voz.map(v => { const poc = vozPocatek(v); return `<div style="padding:8px 0;border-bottom:1px solid var(--border)">
          <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:1.2rem">${_vozIkona(v)}</span>
          <div style="flex:1"><div style="font-weight:700;font-size:.86rem">${_vozEsc(v.nazev)}</div>
            <div style="font-size:.7rem;color:#a8aec8">${_vozEsc((VOZ_TYPY[v.typ] || '').replace(/^\S+\s/, ''))}${v.palivo ? ' · ' + _vozEsc(VOZ_PALIVA[v.palivo] || '') : ''}</div>
            <div style="font-size:.7rem;color:${poc ? '#8b93ad' : '#fbbf24'}">${poc ? `🏁 počátek ${_vozEsc(poc.datum ? poc.datum.split('-').reverse().join('. ') + ' · ' : '')}${poc.tachometr.toLocaleString('cs-CZ')} km` : '🏁 bez počátku – počítá se od 1. tankování'}</div></div>
          <button class="btn btn-sm" style="font-size:.7rem" onclick="vozPocatekUprav('${_vozEsc(v.id)}')">✎ Počátek</button>
          <button class="btn btn-sm" style="font-size:.7rem;color:var(--expense)" onclick="vozidloSmaz('${_vozEsc(v.id)}')">Smazat</button></div>
          ${_vozPocUpravId === v.id ? `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;font-size:.78rem;margin-top:8px">
            <label>Datum koupě<br><input class="fi" type="date" id="vozPocDatum" value="${_vozEsc(poc ? poc.datum : '')}" style="width:150px"></label>
            <label>Tachometr při koupi (km)<br><input class="fi" id="vozPocTach" inputmode="numeric" value="${poc ? poc.tachometr : ''}" style="width:130px"></label>
            <button class="btn btn-sm btn-primary" onclick="vozPocatekUloz('${_vozEsc(v.id)}')">💾 Uložit</button>
            ${poc ? `<button class="btn btn-sm" style="color:var(--expense)" onclick="vozPocatekUloz('${_vozEsc(v.id)}', true)">Zrušit počátek</button>` : ''}</div>` : ''}
        </div>`; }).join('') : '<div style="font-size:.78rem;color:#a8aec8;margin-bottom:8px">Zatím žádné vozidlo.</div>'}
      <div style="margin-top:12px;font-size:.72rem;color:#8b93ad;text-transform:uppercase;letter-spacing:.04em">Přidat vozidlo</div>
      <input class="fi" id="vozNazev" placeholder="Název (Octavia, Honda…)" maxlength="40" style="margin-top:6px;font-size:.84rem">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
        <select class="fi" id="vozTyp" style="font-size:.82rem">${Object.entries(VOZ_TYPY).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
        <select class="fi" id="vozPalivo" style="font-size:.82rem">${Object.entries(VOZ_PALIVA).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
        <label style="font-size:.72rem;color:#a8aec8">Datum koupě<input class="fi" type="date" id="vozPocDatumN" style="font-size:.82rem;margin-top:3px"></label>
        <label style="font-size:.72rem;color:#a8aec8">Tachometr při koupi (km)<input class="fi" id="vozPocTachN" inputmode="numeric" placeholder="např. 63030" style="font-size:.82rem;margin-top:3px"></label>
      </div>
      <div style="font-size:.7rem;color:#8b93ad;margin-top:6px;line-height:1.45">🏁 Nové nebo právě koupené vozidlo: zadej datum koupě a stav tachometru – najeté km, cena za km i spotřeba se počítají od koupě. Necháš-li prázdné, počátkem bude první tankování se stavem tachometru (jeho cena jde jen do Zaplaceno celkem).</div>
      <button class="btn btn-primary" style="width:100%;margin-top:10px" onclick="vozidloPridej()">➕ Přidat</button>
    </div>`;
  });
}
function vozidlaZavri() { _vozPocUpravId = null; const o = document.getElementById('vozOkno'); if (o) o.remove(); }
//  v13.13: úprava počátku u existujícího vozidla (Milan: Octavia koupená s 63 030 km)
let _vozPocUpravId = null;
function vozPocatekUprav(id) { _vozPocUpravId = _vozPocUpravId === id ? null : id; vozidlaSprava(); }
async function vozPocatekUloz(id, zrusit) {
  const v = (_vozidla || {})[id]; if (!v) return;
  const n = Object.assign({}, v);
  if (zrusit) delete n.pocatek;
  else {
    const t = _vozCislo(document.getElementById('vozPocTach')?.value), d = document.getElementById('vozPocDatum')?.value || '';
    if (!(t > 0)) { if (typeof showToast === 'function') showToast('Zadej stav tachometru při koupi'); return; }
    const okD = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
    //  tankování před koupí by nedávalo smysl – upozorni
    const pred = okD ? tankZaznamy(null, id).filter(z => z.datum && z.datum < okD).length : 0;
    if (pred && !confirm(`${pred} tankování je zapsaných PŘED datem koupě. Do Zaplaceno celkem se dál počítají, do ceny za km ne. Pokračovat?`)) return;
    n.pocatek = { tachometr: Math.round(t), datum: okD };
  }
  const ok = await _vozUloz(id, n);
  if (typeof showToast === 'function') showToast(ok ? (zrusit ? '🏁 Počátek zrušen' : '🏁 Počátek uložen') : '⚠️ Uložení se nepovedlo');
  _vozPocUpravId = null; vozidlaSprava();
  if (typeof curPage !== 'undefined' && curPage === 'vozidla') renderVozidlaPage();
  if (_vozDetailId !== null && _vozDetailId !== undefined && document.getElementById('vozDetailOkno')) vozidloDetail(_vozDetailId);
}
async function vozidloPridej() {
  const nazev = (document.getElementById('vozNazev')?.value || '').trim().slice(0, 40);
  if (!nazev) { if (typeof showToast === 'function') showToast('Zadej název vozidla'); return; }
  const id = 'v' + Date.now().toString(36);
  const v = { id, nazev, typ: document.getElementById('vozTyp')?.value || 'auto', palivo: document.getElementById('vozPalivo')?.value || '', kdy: Date.now() };
  //  v13.13: počátek – datum koupě + tachometr
  const pT = _vozCislo(document.getElementById('vozPocTachN')?.value), pD = document.getElementById('vozPocDatumN')?.value || '';
  if (pT > 0) v.pocatek = { tachometr: Math.round(pT), datum: /^\d{4}-\d{2}-\d{2}$/.test(pD) ? pD : '' };
  const ok = await _vozUloz(id, v);
  if (typeof showToast === 'function') showToast(ok ? '🚗 Vozidlo přidáno' : '⚠️ Uložení se nepovedlo');
  try { localStorage.setItem('ff_vozidloPosl', id); } catch (e) {}
  if (_tankForm) { _tankForm.vozidloId = id; if (v.palivo) _tankForm.palivo = v.palivo; }
  vozidlaSprava(); tankObnov(); if (typeof curPage !== 'undefined' && curPage === 'vozidla') renderVozidlaPage();
}
async function vozidloSmaz(id) {
  const n = tankZaznamy(null, id).length;
  if (!confirm(n ? `Smazat vozidlo? ${n} tankování zůstane uloženo, jen bez vozidla.` : 'Smazat vozidlo?')) return;
  await _vozUloz(id, null);
  vozidlaSprava(); tankObnov(); if (typeof curPage !== 'undefined' && curPage === 'vozidla') renderVozidlaPage();
}
Object.assign(window, { vozidlaSprava, vozidlaZavri, vozidloPridej, vozidloSmaz, loadVozidla, vozidlaSeznam, vozPocatekUprav, vozPocatekUloz });

// ── stránka 🚗 Vozidla ──
const _vozKc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
const _vozDes = (v, d) => v == null ? '—' : v.toFixed(d).replace('.', ',');

function vozidlaKartaHTML(nazev, ikona, st, jed, id) {
  const dl = (l, v, p) => `<div style="background:var(--bg);border-radius:10px;padding:9px 11px">
      <div style="font-size:.66rem;color:#a8aec8">${l}</div><div style="font-size:1.05rem;font-weight:800;color:var(--text)">${v}</div>
      ${p ? `<div style="font-size:.62rem;color:#8b93ad">${p}</div>` : ''}</div>`;
  const posl12 = st.mesice.slice(-12);
  const max = Math.max(1, ...posl12.map(m => m.kc));
  const graf = posl12.length ? `<div style="display:flex;align-items:flex-end;gap:4px;height:70px;margin-top:10px">${posl12.map(m =>
      `<div title="${m.mesic}: ${_vozKc(m.kc)} · ${_vozDes(m.litry, 1)} ${jed}" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px">
        <div style="width:100%;height:${Math.max(3, m.kc / max * 58)}px;background:linear-gradient(180deg,#60a5fa,#3b82f6);border-radius:3px 3px 0 0"></div>
        <div style="font-size:.52rem;color:#8b93ad">${m.mesic.slice(5)}</div></div>`).join('')}</div>` : '';
  return `<div class="card" style="margin-bottom:12px"><div class="card-body">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
      ${ffIlustrace(ikona === '🔌' ? 'elektro' : 'pumpa', 46)}
      <div style="flex:1"><div style="font-weight:800;font-size:1rem;color:var(--text)">${_vozEsc(nazev)}</div>
        <div style="font-size:.72rem;color:#a8aec8">${st.pocet} tankování${st.posledniTachometr ? ' · tachometr ' + st.posledniTachometr.toLocaleString('cs-CZ') + ' km' : ''}</div></div>
      <button class="btn btn-sm" onclick="vozidloDetail('${_vozEsc(id || '')}')">📊 Detail</button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">
      ${dl('Spotřeba', st.spotreba != null ? _vozDes(st.spotreba, 1) + ' ' + jed + '/100 km' : '—', st.spotreba != null ? (st.spolehliva ? 'klouzavý průměr' : 'přibližná – zpřesní se dalším tankováním') : 'potřebuje 2 stavy tachometru')}
      ${dl('Cena za km', st.cenaZaKm != null ? _vozDes(st.cenaZaKm, 2) + ' Kč' : '—', st.km ? 'ujeto ' + st.km.toLocaleString('cs-CZ') + ' km ' + (st.odKoupe ? 'od koupě' : 'od 1. tankování') : '')}
      ${dl('Průměrná cena', st.cenaEfektivni != null ? _vozDes(st.cenaEfektivni, 2) + ' Kč/' + jed : '—', 'co jsi opravdu zaplatil')}
      ${dl('Natankováno', _vozDes(st.litryCelkem, 1) + ' ' + jed, _vozKc(st.kcCelkem))}
      ${st.usetreno > 0 ? dl('Ušetřeno na kuponech', '<span style="color:var(--income)">' + _vozKc(st.usetreno) + '</span>', 'proti ceně u stojanu') : ''}
    </div>
    ${graf}
  </div></div>`;
}

function renderVozidlaPage() {
  const el = document.getElementById('vozidlaContent'); if (!el) return;
  if (_vozidla === null) { el.innerHTML = '<div class="empty"><div class="ei">🚗</div><div class="et">Načítám…</div></div>'; loadVozidla().then(() => { if (_vozidla !== null) renderVozidlaPage(); }); return; }   // v12.46: bez přihlášení se nenačte nic → nevolat znovu (jinak nekonečná smyčka a zamrzlá stránka)
  const D = getData();
  const voz = vozidlaSeznam();
  const intro = (typeof tabIntro === 'function') ? tabIntro('vozidla', '🚗', 'Vozidla a tankování',
    'Kolik litrů jsi natankoval, za kolik, kolik jsi najel a jaká je skutečná spotřeba. Údaje zapisuješ přímo u transakce v kategorii <strong>Auto › Palivo</strong> (blok ⛽ Tankování) – nic se nezapisuje dvakrát a peníze se nepočítají dvakrát.') : '';
  const karty = voz.map(v => vozidlaKartaHTML(v.nazev, _vozIkona(v), tankStatistiky(tankZaznamy(D, v.id), vozPocatek(v)), v.palivo === 'elektrina' ? 'kWh' : 'l', v.id)).join('');
  const bez = tankZaznamy(D, '');
  const kartaBez = bez.length ? vozidlaKartaHTML('Bez přiřazeného vozidla', '⛽', tankStatistiky(bez), 'l', '') : '';
  el.innerHTML = intro + `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <button class="btn btn-primary" onclick="vozidlaSprava()">🚗 ${voz.length ? 'Spravovat vozidla' : 'Přidat vozidlo'}</button>
    </div>
    ${_tankUctenkyHTML(D)}${karty}${kartaBez}
    ${!voz.length && !bez.length ? `<div class="empty"><div class="ei">⛽</div><div class="et">Zatím žádná tankování</div>
      <div style="font-size:.78rem;color:#a8aec8;margin-top:6px;line-height:1.5">Přidej vozidlo a u další transakce v <b>Auto › Palivo</b> vyplň litry a stav tachometru.</div></div>` : ''}
`;
}
window.renderVozidlaPage = renderVozidlaPage;

//  S24 (v11.12, Milan): převod starých poznámek odstraněn – evidenci vede v jiné aplikaci.

//  Poznámka napsaná až po výběru kategorie („20l 83448") doplní prázdný blok.
function tankDoplnZPoznamky() {
  const el = document.getElementById('txTankBlock');
  if (!el || el.style.display === 'none' || (_tankForm && _tankForm._z)) return;
  const f = _tankForm || {};
  if (_vozCislo(f.litry) > 0 || _vozCislo(f.tachometr) > 0) return;
  const p = tankZPoznamky(document.getElementById('txNote')?.value || '');
  if (!p.litry && !p.tachometr) return;
  _tankForm = Object.assign(f, p);
  tankObnov();
}
window.tankDoplnZPoznamky = tankDoplnZPoznamky;
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('change', e => { if (e.target && e.target.id === 'txNote') tankDoplnZPoznamky(); });
  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'txAmt') { const i = document.getElementById('tankInfo'); if (i) i.innerHTML = tankInfoText(); }
  });
}

// ══════════════════════════════════════════════════════
//  S24 (v11.14, Milan): DETAIL VOZIDLA + PŘÍSPĚVKY NA CESTU
//  cesta: Majetek → 🚗 Vozidla → karta vozidla → „📊 Detail"
//  Tabulka tankování (datum, tachometr, ujeto, litry, cena/l, zaplaceno),
//  souhrn a grafy. Příspěvky od lidí (spolujízda, „cashback" od kolegů) jsou
//  PŘÍJMOVÉ transakce s t.vozPrispevek = {vozidloId, od} – zapíší se jednou
//  (jsou to skutečně přijaté peníze), vozidlo z nich jen počítá čistý náklad.
// ══════════════════════════════════════════════════════

//  Jednoduchý sloupcový graf (SVG přes HTML) – sdílí ho i meridla.js.
function ffGrafSloupce(data, o) {
  o = o || {};
  if (!data || !data.length) return '';
  const max = Math.max(1e-9, ...data.map(d => (d.a || 0) + (d.b || 0)));
  const vyska = o.vyska || 90;
  //  S28 (v12.16, FIX-497, Milan: „popis sloupečků se překrývá“): popisek „05/25“ byl na telefonu u 12+
  //  sloupců širší než sloupec. Měsíc (d.mesic = 'YYYY-MM') se teď popisuje číslem měsíce a rok jen pod
  //  prvním sloupcem a pod lednem; víc sloupců = menší písmo a užší mezera.
  const mnoho = data.length > 8, pis = data.length > 16 ? '.58rem' : mnoho ? '.64rem' : '.7rem';
  const _pop = (d, i) => {
    if (!d.mesic) return `<div style="font-size:${pis};color:#a8aec8;margin-top:3px;white-space:nowrap">${_vozEsc(d.popis || '')}</div>`;
    const m = +String(d.mesic).slice(5, 7), rok = i === 0 || m === 1 ? '’' + String(d.mesic).slice(2, 4) : '';
    //  rok je mimo tok (position:absolute) – nerozšíří sloupec; sousedé pod sebou rok nemají, takže se nepřekryje
    return `<div style="font-size:${pis};color:#a8aec8;margin-top:3px;white-space:nowrap;line-height:1.15;text-align:center">${m}<div style="position:relative;height:1.15em">${rok ? `<span style="position:absolute;left:50%;transform:translateX(-50%);color:#7e84a0">${rok}</span>` : ''}</div></div>`;
  };
  return `<div style="display:flex;align-items:flex-end;justify-content:${data.length < 8 ? 'center' : 'flex-start'};gap:${data.length > 16 ? 1 : mnoho ? 4 : 6}px;height:${vyska + 30}px;overflow-x:auto">${data.map((d, i) => {
    const ha = (d.a || 0) / max * vyska, hb = (d.b || 0) / max * vyska;
    return `<div title="${_vozEsc(d.titul || '')}" style="flex:1;min-width:${o.min || 10}px;max-width:64px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">
      ${hb > 0 ? `<div style="width:100%;height:${Math.max(2, hb)}px;background:${o.barvaB || '#a78bfa'};border-radius:3px 3px 0 0"></div>` : ''}
      <div style="width:100%;height:${Math.max(ha > 0 ? 2 : 0, ha)}px;background:${o.barva || '#60a5fa'};border-radius:${hb > 0 ? '0' : '3px 3px'} 0 0"></div>
      ${_pop(d, i)}</div>`;
  }).join('')}</div>`;
}
//  Čárový graf jedné řady (cena za litr v čase apod.).
function ffGrafCara(body, o) {
  o = o || {};
  const b = (body || []).filter(x => x && x.y != null);
  if (b.length < 2) return '';
  //  S27 (v11.87, Milan: „čára zasahuje do osy“): popisky osy mají vlastní pruh vlevo, čára začíná za ním.
  const W = 600, H = o.vyska || 150, P = 20, PL = 150, PR = 14;
  const ys = b.map(x => x.y), mn = Math.min(...ys), mx = Math.max(...ys), r = (mx - mn) || 1;
  const X = i => PL + i * (W - PL - PR) / (b.length - 1), Y = v => H - P - (v - mn) / r * (H - 2 * P);
  const d = b.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.y).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
    <path d="${d}" fill="none" stroke="${o.barva || '#34d399'}" stroke-width="3.5"/>
    ${b.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.y).toFixed(1)}" r="6" fill="${o.barva || '#34d399'}"><title>${_vozEsc(x.titul || '')}</title></circle>`).join('')}
    <line x1="${PL - 6}" y1="${P - 4}" x2="${PL - 6}" y2="${H - P + 4}" stroke="rgba(148,163,184,.35)"/>
    <text x="${PL - 12}" y="${Y(mx) + 4}" font-size="24" fill="#a8aec8" text-anchor="end">${_vozEsc(o.fmt ? o.fmt(mx) : mx)}</text>
    ${mn !== mx ? `<text x="${PL - 12}" y="${Y(mn) + 4}" font-size="24" fill="#a8aec8" text-anchor="end">${_vozEsc(o.fmt ? o.fmt(mn) : mn)}</text>` : ''}</svg>`;
}
window.ffGrafSloupce = ffGrafSloupce; window.ffGrafCara = ffGrafCara;

//  Úseky mezi tankováními (čistá funkce).
function tankUseky(zaznamy, pocatek) {
  const z = _tankSPocatkem(zaznamy, pocatek);   // v13.13: i řádek 🏁 počátku (koupě)
  let predTach = null, prvniTach = true;
  return z.map(x => {
    //  v13.13: první stav tachometru = počátek sledování (bez koupě je to první tankování)
    const zacatek = x.tachometr > 0 && prvniTach; if (x.tachometr > 0) prvniTach = false;
    const ujeto = (x.tachometr > 0 && predTach != null && x.tachometr > predTach) ? x.tachometr - predTach : null;
    if (x.tachometr > 0) predTach = x.tachometr;
    return Object.assign({}, x, {
      ujeto, zacatek,
      cenaZaplacenoL: x.litry > 0 ? x.zaplaceno / x.litry : null,
      spotrebaUseku: (ujeto && x.litry > 0) ? x.litry / ujeto * 100 : null,
    });
  });
}
window.tankUseky = tankUseky;

//  v12.70 (Milan: „chtěl bych statistiku + graf: kolik km jsem ujel za měsíc, kolik benzínu spotřeboval
//  a kolik zaplatil“). Po měsících z úseků mezi tankováními (čistá funkce):
//   • Najeto = rozdíl tachometru od minulého tankování, připsaný měsíci, kdy jsi tankoval (km mezi
//     tankováními appka do dnů nerozpočítává – nehádá, kdy jsi jel),
//   • Natankováno a Zaplaceno = tankování v tom měsíci.
//  Součty za všechny měsíce = dlaždice Najeto, Natankováno, Zaplaceno celkem nahoře (stejný výpočet).
//  Měsíce bez tankování mezi prvním a posledním se ukážou s nulou, ať graf nepřeskakuje.
function tankMesice(useky) {
  const m = {};
  (useky || []).forEach(x => {
    const k = String((x && x.datum) || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(k)) return;
    if (x.pocatek) return;   // v13.13: řádek koupě není tankování
    const o = m[k] || (m[k] = { mesic: k, km: 0, litry: 0, kc: 0, pocet: 0 });
    o.litry += x.litry || 0; o.kc += x.zaplaceno || 0; o.pocet++;
    if (x.ujeto > 0) o.km += x.ujeto;
  });
  const kl = Object.keys(m).sort();
  if (!kl.length) return [];
  const out = [];
  let [y, mm] = kl[0].split('-').map(Number);
  const [yk, mk] = kl[kl.length - 1].split('-').map(Number);
  for (let g = 0; g < 600 && (y < yk || (y === yk && mm <= mk)); g++) {
    const k = y + '-' + String(mm).padStart(2, '0');
    out.push(m[k] || { mesic: k, km: 0, litry: 0, kc: 0, pocet: 0 });
    if (++mm > 12) { mm = 1; y++; }
  }
  return out;
}
window.tankMesice = tankMesice;
const TANK_MES_RADY = {
  km:    { label: 'Najeto',      ikona: '🛣️', barva: '#60a5fa' },
  litry: { label: 'Natankováno', ikona: '⛽', barva: '#f59e0b' },
  kc:    { label: 'Zaplaceno',   ikona: '💰', barva: '#34d399' },
};
function tankMesRada() { let v = ''; try { v = localStorage.getItem('ffTankMesRada') || ''; } catch (e) {} return TANK_MES_RADY[v] ? v : 'km'; }
function tankMesNastav(k) { if (!TANK_MES_RADY[k]) return; try { localStorage.setItem('ffTankMesRada', k); } catch (e) {} if (_vozDetailId !== undefined) vozidloDetail(_vozDetailId); }
window.tankMesNastav = tankMesNastav;
//  Karta „Po měsících“ v detailu vozidla: přepínač Najeto / Natankováno / Zaplaceno, graf s průměrem,
//  klepnutí na sloupec vypíše měsíc, pod grafem tabulka posledních 12 měsíců se součtem.
function tankMesiceHTML(us, jed, gid) {
  const vse = tankMesice(us);
  if (!vse.length) return '';
  const mes = vse.slice(-12), rada = tankMesRada(), R = TANK_MES_RADY[rada];
  const jedR = rada === 'km' ? 'km' : rada === 'litry' ? jed : 'Kč';
  const f = (v, k) => k === 'kc' ? _vozKc(v) : k === 'km' ? Math.round(v).toLocaleString('cs-CZ') + ' km' : _vozDes(v, 1) + ' ' + jed;
  const cteni = i => { const x = mes[i]; const [yy, m2] = x.mesic.split('-');
    return `<b>${(typeof CZ_M !== 'undefined' ? CZ_M[+m2 - 1] : m2) + ' ' + yy}</b>: najeto <b>${f(x.km, 'km')}</b> · natankováno <b>${f(x.litry, 'litry')}</b> · zaplaceno <b>${f(x.kc, 'kc')}</b> · ${x.pocet}× tankování`; };
  const hod = mes.map(x => x[rada]);
  const prumer = hod.reduce((a, b) => a + b, 0) / mes.length;
  const chipy = Object.keys(TANK_MES_RADY).map(k => `<button type="button" class="vg-chip${k === rada ? ' on' : ''}" aria-pressed="${k === rada}" onclick="tankMesNastav('${k}')">${TANK_MES_RADY[k].ikona} ${TANK_MES_RADY[k].label}</button>`).join('');
  let graf;
  if (typeof _vyplSloupce === 'function' && typeof _vyplOsa === 'function') {
    const osa = _vyplOsa(Math.max(...hod, prumer) * 1.08);
    graf = (typeof VYPL_CSS === 'string' ? VYPL_CSS : '') + _vyplSloupce({ id: gid, mesice: mes.map(x => x.mesic), serie: [{ k: rada, barva: R.barva, hodnoty: hod }],
      yMax: osa.max, ticks: osa.ticks, fmtTick: t => rada === 'kc' && typeof _vyplKcOsa === 'function' ? _vyplKcOsa(t) : Math.round(t).toLocaleString('cs-CZ'),
      prumer: { v: prumer, label: 'Ø ' + f(prumer, rada) }, popisky: [], fmtHodnota: v => f(v, rada), vyska: 150, cteni });
  } else graf = ffGrafSloupce(mes.map(x => ({ mesic: x.mesic, a: x[rada], titul: cteni(mes.indexOf(x)).replace(/<[^>]+>/g, '') })), { barva: R.barva });
  const sum = k => mes.reduce((a, x) => a + x[k], 0);
  const th = t => `<th style="text-align:right;padding:5px 8px;font-size:.8rem;color:#a8aec8;font-weight:600;white-space:nowrap">${t}</th>`;
  const td = (t, l) => `<td style="text-align:${l ? 'left' : 'right'};padding:5px 8px;font-size:.88rem;white-space:nowrap">${t}</td>`;
  const tab = `<div style="overflow-x:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse">
    <thead><tr style="border-bottom:1px solid var(--border)">${th('Měsíc').replace('right', 'left')}${th('Najeto')}${th('Natankováno')}${th('Zaplaceno')}${th('Tankování')}</tr></thead>
    <tbody>${mes.slice().reverse().map(x => `<tr style="border-bottom:1px solid var(--border)">${td(x.mesic.split('-').reverse().join('/'), true)}${td(x.km ? f(x.km, 'km') : '—')}${td(x.litry ? f(x.litry, 'litry') : '—')}${td(x.kc ? f(x.kc, 'kc') : '—')}${td(x.pocet || '—')}</tr>`).join('')}
    <tr style="font-weight:800">${td(mes.length < vse.length ? 'Posledních 12 měs.' : 'Celkem', true)}${td(f(sum('km'), 'km'))}${td(f(sum('litry'), 'litry'))}${td(f(sum('kc'), 'kc'))}${td(sum('pocet'))}</tr></tbody></table></div>`;
  return `<div style="margin-top:16px;font-size:.88rem;color:#8b93ad;text-transform:uppercase;letter-spacing:.04em">📅 Po měsících</div>
    <div class="vg-chipy" style="margin-top:6px" role="group" aria-label="Co ukázat v grafu">${chipy}</div>
    <div role="img" aria-label="Graf: ${R.label.toLowerCase()} po měsících (${jedR})">${graf}</div>
    ${tab}
    <div style="font-size:.78rem;color:#8b93ad;margin-top:4px">Najeto = rozdíl tachometru od minulého tankování, připsaný měsíci, kdy jsi tankoval. Měsíc bez tankování má 0 – km z něj se připíšou k dalšímu tankování.</div>`;
}
window.tankMesiceHTML = tankMesiceHTML;

//  S24 (v11.17, Milan: „příspěvek zapsaný v Transakcích se do Vozidla nepropíše"):
//  příspěvek se pozná i podle podkategorie „Příspěvek na cestu" / spolujízda, ne jen
//  podle vazby z formuláře vozidla. Bez vazby: má-li uživatel jediné vozidlo, patří
//  jemu; jinak je „nepřiřazený" (vozidloId '') a detail ho ukáže s výzvou k přiřazení.
const PRISP_RE = /p[řr][íi]sp[ěe]vek na cestu|spoluj[íi]zd/i;
function prispevekVozidlo(t, voz) {
  if (t.vozPrispevek && t.vozPrispevek.vozidloId) return t.vozPrispevek.vozidloId;
  voz = voz || vozidlaSeznam();
  return voz.length === 1 ? voz[0].id : '';
}
function prispevkyZaznamy(D, vozidloId) {
  D = D || getData();
  const voz = vozidlaSeznam();
  return (D.transactions || []).filter(t => t && t.type === 'income' && (t.vozPrispevek || PRISP_RE.test(t.subcat || '') || PRISP_RE.test(t.name || '')))
    .map(t => ({ id: t.id, datum: t.date || '', castka: (typeof txCZK === 'function') ? txCZK(t, D) : (parseFloat(t.amount || t.amt) || 0), castkaPuv: parseFloat(t.amount || t.amt) || 0,
      od: (t.vozPrispevek && t.vozPrispevek.od) || '', vozidloId: prispevekVozidlo(t, voz), propojeno: !!t.vozPrispevek, nazev: t.name || '' }))
    .filter(x => vozidloId == null || x.vozidloId === vozidloId)
    .sort((a, b) => (b.datum || '').localeCompare(a.datum || ''));
}
window.prispevkyZaznamy = prispevkyZaznamy;

let _vozDetailId = null;
function vozidloDetail(id) {
  _vozDetailId = id;
  const D = getData();
  const v = id ? vozidlaSeznam().find(x => x.id === id) : null;
  const nazev = v ? v.nazev : 'Bez přiřazeného vozidla';
  const jed = v && v.palivo === 'elektrina' ? 'kWh' : 'l';
  const zazn = tankZaznamy(D, id || '');
  const poc = vozPocatek(v);   // v13.13
  const st = tankStatistiky(zazn, poc);
  const us = tankUseky(zazn, poc);
  const pr = id ? prispevkyZaznamy(D, id) : [];
  const prSum = pr.reduce((a, p) => a + p.castka, 0);
  const cisty = st.kcCelkem - prSum;
  const cistyKm = vozCistyKm(st, pr);   // v13.13 (TODO-390): stejný základ jako Cena za km
  const fmtKc = x => x == null ? '—' : _vozDes(x, 2).replace(/,00$/, '') + ' Kč';
  const dl = (l, h, p) => `<div style="background:var(--bg);border-radius:10px;padding:9px 11px"><div style="font-size:.82rem;color:#a8aec8">${l}</div>
      <div style="font-size:1.02rem;font-weight:800;color:var(--text)">${h}</div>${p ? `<div style="font-size:.78rem;color:#8b93ad">${p}</div>` : ''}</div>`;
  const th = t => `<th style="text-align:right;padding:6px 8px;font-size:.82rem;color:#a8aec8;font-weight:600;white-space:nowrap">${t}</th>`;
  const td = (t, l) => `<td style="text-align:${l ? 'left' : 'right'};padding:6px 8px;font-size:.92rem;white-space:nowrap">${t}</td>`;
  const tab = us.length ? `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr style="border-bottom:1px solid var(--border)">${th('Datum').replace('right', 'left')}${th('Tachometr')}${th('Ujeto')}${th('Natankováno')}${th('Cena/' + jed)}${th('Zaplaceno')}${st.usetreno > 0 ? th('Ušetřeno') : ''}${th('Spotřeba')}${th('')}</tr></thead>
      <tbody>${us.slice().reverse().map(x => x.pocatek ? `<tr style="border-bottom:1px solid var(--border);background:rgba(96,165,250,.07)">
        ${td(_vozEsc(x.datum ? x.datum.split('-').reverse().join('. ') : '—') + '<div style="font-size:.76rem;color:#60a5fa">🏁 koupě vozidla</div>', true)}
        ${td(x.tachometr.toLocaleString('cs-CZ') + ' km')}${td('—')}${td('—')}${td('—')}${td('—')}${st.usetreno > 0 ? td('—') : ''}${td('—')}
        ${td(`<button onclick="vozidlaSprava();vozPocatekUprav('${_vozEsc(id || '')}')" title="Upravit počátek" style="background:none;border:1px solid var(--border);border-radius:7px;color:var(--text);cursor:pointer;padding:3px 8px">✏️</button>`)}</tr>`
      : `<tr style="border-bottom:1px solid var(--border)${x.cenaZaplacenoL && (x.cenaZaplacenoL < 15 || x.cenaZaplacenoL > 90) ? ';background:rgba(251,191,36,.08)' : ''}">
        ${td(_vozEsc(x.datum.split('-').reverse().join('. ')) + (x.zacatek ? '<div style="font-size:.76rem;color:#60a5fa" title="Cena jde jen do Zaplaceno celkem – km před ním aplikace nezná">🏁 počátek sledování</div>' : ''), true)}
        ${td(x.tachometr ? x.tachometr.toLocaleString('cs-CZ') + ' km' : '—')}
        ${td(x.ujeto ? x.ujeto.toLocaleString('cs-CZ') + ' km' : '—')}
        ${td(x.litry ? _vozDes(x.litry, 2) + ' ' + jed : '—')}
        ${td(x.cenaZaplacenoL ? _vozDes(x.cenaZaplacenoL, 2) + (x.cenaStojan ? `<div style="font-size:.76rem;color:#8b93ad">stojan ${_vozDes(x.cenaStojan, 2)}</div>` : '') : '—')}
        ${td(fmtKc(x.zaplaceno))}
        ${st.usetreno > 0 ? td(x.cenaStojan > 0 && x.litry > 0 && x.litry * x.cenaStojan > (x.zaplaceno || 0) ? `<span style="color:var(--income)">${fmtKc(x.litry * x.cenaStojan - x.zaplaceno)}</span><div style="font-size:.74rem;color:#8b93ad">${_vozDes(x.litry, 2)} × ${_vozDes(x.cenaStojan, 2)}</div>` : '—') : ''}
        ${td(x.spotrebaUseku ? _vozDes(x.spotrebaUseku, 1) : '—')}
        ${td(`${x.cenaZaplacenoL && (x.cenaZaplacenoL < 15 || x.cenaZaplacenoL > 90) ? '<span title="Cena za litr nevypadá jako palivo – zkontroluj nebo odeber" style="color:#fbbf24">⚠️</span> ' : ''}<button onclick="tankUpravit('${_vozEsc(x.id)}')" title="Upravit / odebrat" style="background:none;border:1px solid var(--border);border-radius:7px;color:var(--text);cursor:pointer;padding:3px 8px">✏️</button>`)}</tr>
        ${_tankUpravId == x.id ? `<tr><td colspan="9" style="padding:8px;background:var(--bg)">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;font-size:.82rem;position:sticky;left:8px;max-width:calc(100vw - 72px);white-space:normal">
            <label>Tachometr km<br><input class="fi" id="tuETach_${_vozEsc(x.id)}" inputmode="numeric" value="${x.tachometr || ''}" style="width:110px"></label>
            <label>Natankováno ${jed}<br><input class="fi" id="tuELitry_${_vozEsc(x.id)}" inputmode="decimal" value="${x.litry || ''}" style="width:90px"></label>
            <label>Zaplaceno Kč<br><input class="fi" id="tuEKc_${_vozEsc(x.id)}" inputmode="decimal" value="${x.zaplaceno || ''}" style="width:100px"></label>
            <label>Cena u stojanu<br><input class="fi" id="tuEStojan_${_vozEsc(x.id)}" inputmode="decimal" value="${x.cenaStojan || ''}" style="width:90px"></label>
            <label style="display:flex;gap:5px;align-items:center;padding-bottom:8px"><input type="checkbox" id="tuEPlna_${_vozEsc(x.id)}" ${x.plna ? 'checked' : ''}> plná nádrž</label>
            <button class="btn btn-sm btn-primary" onclick="tankUpravUloz('${_vozEsc(x.id)}')">💾 Uložit</button>
            <button class="btn btn-sm" style="color:var(--expense)" onclick="tankOdeber('${_vozEsc(x.id)}')">🗑 Odebrat z tankování</button>
            <button class="btn btn-sm btn-ghost" onclick="tankUpravit('${_vozEsc(x.id)}')">Zrušit</button></div></td></tr>` : ''}`).join('')}
      <tr style="font-weight:800">${td('Celkem', true)}${td('')}${td(st.km ? st.km.toLocaleString('cs-CZ') + ' km' : '—')}${td(_vozDes(st.litryCelkem, 2) + ' ' + jed)}${td(st.cenaEfektivni ? _vozDes(st.cenaEfektivni, 2) : '—')}${td(fmtKc(st.kcCelkem))}${st.usetreno > 0 ? td('<span style="color:var(--income)">' + fmtKc(st.usetreno) + '</span>') : ''}${td(st.spotreba ? _vozDes(st.spotreba, 1) : '—')}${td('')}</tr>
      </tbody></table></div>
      <div style="font-size:.8rem;color:#8b93ad;margin-top:4px">Spotřeba úseku = natankováno ÷ ujeto od minula. Bez plné nádrže kolísá – spolehlivý je klouzavý průměr v souhrnu.
        ${st.odKoupe ? '🏁 Najeto, Cena za km a Spotřeba se počítají od koupě vozidla.' : '🏁 Počátkem je první tankování se stavem tachometru – jeho cena je jen v Zaplaceno celkem, Cena za km a Spotřeba začínají od dalšího. Datum koupě a tachometr zadáš v 🚗 Spravovat vozidla → ✎ Počátek.'}</div>`
    : '<div style="font-size:.92rem;color:#a8aec8">Zatím žádné tankování.</div>';
  const ceny = us.filter(x => x.cenaZaplacenoL).map(x => ({ y: x.cenaZaplacenoL, titul: `${x.datum}: ${_vozDes(x.cenaZaplacenoL, 2)} Kč/${jed}` }));
  const prHTML = id ? `<div style="margin-top:16px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:.88rem;color:#8b93ad;text-transform:uppercase;letter-spacing:.04em">🤝 Příspěvky na cestu</div>
        <button class="btn btn-sm" onclick="vozPrispevekForm('${_vozEsc(id)}')">➕ Zapsat příspěvek</button></div>
      <div style="font-size:.84rem;color:#8b93ad;margin:4px 0 6px">Kolegové, spolujízda, vratky – zapíše se jako příjem (jednou) a sníží čistý náklad vozidla.</div>
      ${pr.length ? pr.map(p => `<div style="border-top:1px solid var(--border)">
          <button type="button" onclick="vozPrUprav('${_vozEsc(p.id)}')" title="Upravit nebo smazat příspěvek" aria-expanded="${_vozPrUpravId == p.id}"
            style="display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;background:none;border:none;color:var(--text);font-size:.92rem;padding:7px 0;cursor:pointer;text-align:left">
            <span>${_vozEsc(p.datum.split('-').reverse().join('. '))} · ${_vozEsc(p.od || p.nazev || 'příspěvek')}</span>
            <span style="white-space:nowrap"><span style="color:var(--income)">+${_vozKc(p.castka)}</span> <span style="font-size:.8rem;border:1px solid var(--border);border-radius:7px;padding:2px 7px;margin-left:4px">✏️</span></span></button>
          ${_vozPrUpravId == p.id ? `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;font-size:.82rem;padding:4px 0 10px">
            <label>Datum<br><input class="fi" type="date" id="vozPrEDatum" value="${_vozEsc(p.datum)}" style="width:150px"></label>
            <label>Částka Kč<br><input class="fi" id="vozPrECastka" inputmode="decimal" value="${_vozEsc(String(Math.round(p.castkaPuv * 100) / 100).replace('.', ','))}" style="width:100px"></label>
            <label style="flex:1 1 160px">Od koho<br><input class="fi" id="vozPrEOd" maxlength="40" value="${_vozEsc(p.od)}" style="width:100%"></label>
            <button class="btn btn-sm btn-primary" onclick="vozPrUlozUpravu('${_vozEsc(p.id)}')">💾 Uložit</button>
            <button class="btn btn-sm" style="color:var(--expense)" onclick="vozPrSmaz('${_vozEsc(p.id)}')">🗑 Smazat</button>
            <button class="btn btn-sm btn-ghost" onclick="vozPrUprav('${_vozEsc(p.id)}')">Zrušit</button></div>` : ''}</div>`).join('') : '<div style="font-size:.92rem;color:#a8aec8">Zatím žádné.</div>'}
      ${(() => { const nep = prispevkyZaznamy(D, ''); return nep.length ? `<div style="font-size:.86rem;color:#fbbf24;margin-top:8px">⚠️ ${nep.length} příspěvků z Transakcí nemá vybrané vozidlo (máš víc vozidel). Otevři transakci a vyber vozidlo v bloku 🚗.</div>` : ''; })()}
    </div>` : '';
  let o = document.getElementById('vozDetailOkno');
  if (!o) {
    o = document.createElement('div'); o.id = 'vozDetailOkno';
    o.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(8,10,20,.85);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 10px calc(16px + env(safe-area-inset-bottom))';
    o.addEventListener('click', e => { if (e.target === o) vozidloDetailZavri(); });
    document.body.appendChild(o);
  }
  o.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:1100px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.05rem;color:var(--text)">${ffIlustrace(v && v.typ === 'elektro' ? 'elektro' : 'pumpa', 38)} ${v ? _vozIkona(v) : '⛽'} ${_vozEsc(nazev)} · detail</div>
      <button onclick="vozidloDetailZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px">
      ${dl('Zaplaceno celkem', _vozKc(st.kcCelkem), st.pocet + ' tankování')}
      ${dl('Najeto', st.km ? st.km.toLocaleString('cs-CZ') + ' km' : '—', (st.posledniTachometr ? 'tachometr ' + st.posledniTachometr.toLocaleString('cs-CZ') : '') + (st.km ? (st.odKoupe ? ' · od koupě' : ' · od 1. tankování') : ''))}
      ${dl('Natankováno', _vozDes(st.litryCelkem, 1) + ' ' + jed, st.cenaEfektivni ? 'Ø ' + _vozDes(st.cenaEfektivni, 2) + ' Kč/' + jed : '')}
      ${dl('Spotřeba', st.spotreba != null ? _vozDes(st.spotreba, 1) + ' ' + jed + '/100 km' : '—', st.spolehliva ? 'klouzavý průměr' : 'přibližná')}
      ${dl('Cena za km', st.cenaZaKm != null ? _vozDes(st.cenaZaKm, 2) + ' Kč' : '—', '')}
      ${id ? dl('Příspěvky', '<span style="color:var(--income)">' + _vozKc(prSum) + '</span>', pr.length + '×') : ''}
      ${id && prSum ? dl('Čistý náklad', _vozKc(cisty), cistyKm != null ? _vozDes(cistyKm, 2) + ' Kč/km · jako Cena za km' : '') : ''}
      ${st.usetreno > 0 ? dl('Ušetřeno na kuponech', '<span style="color:var(--income)">' + _vozKc(st.usetreno) + '</span>', 'cena u stojanu × litry − zaplaceno · ' + us.filter(x => x.cenaStojan > 0 && x.litry > 0 && x.litry * x.cenaStojan > (x.zaplaceno || 0)).length + '× (sloupec Ušetřeno)') : ''}
    </div>
    ${tankMesiceHTML(us, jed, 'tankMesGraf')}${/* v12.70: nahradilo graf „Útrata za palivo po měsících“ (je v něm jako Zaplaceno) */''}
    ${ceny.length >= 2 ? `<div style="margin-top:14px;font-size:.88rem;color:#8b93ad;text-transform:uppercase;letter-spacing:.04em">Zaplacená cena za ${jed}</div>${ffGrafCara(ceny, { barva: '#34d399', fmt: x => _vozDes(x, 2) + ' Kč' })}` : ''}
    <div style="margin-top:16px;font-size:.88rem;color:#8b93ad;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">Tankování</div>
    ${tab}
    ${prHTML}
  </div>`;
}
function vozidloDetailZavri() { _vozDetailId = null; const o = document.getElementById('vozDetailOkno'); if (o) o.remove(); }

//  Příspěvek na cestu = příjmová transakce (výchozí Ostatní příjmy).
function vozPrispevekForm(id) {
  const D = getData();
  const inc = (D.categories || []).filter(c => c.type === 'income' || c.type === 'both');
  const vych = inc.find(c => c.id === 'cat8') || inc[0];
  let o = document.getElementById('vozOkno');
  if (!o) { o = document.createElement('div'); o.id = 'vozOkno';
    o.style.cssText = 'position:fixed;inset:0;z-index:10070;background:rgba(8,10,20,.85);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:16px 12px';
    o.addEventListener('click', e => { if (e.target === o) vozidlaZavri(); }); document.body.appendChild(o); }
  const dnes = (typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10));
  o.innerHTML = `<div style="background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:420px">
    <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:800;font-size:1rem;color:var(--text)">🤝 Příspěvek na cestu</div>
      <button onclick="vozidlaZavri()" style="background:none;border:none;color:#a8aec8;font-size:1.3rem;cursor:pointer">✕</button></div>
    <div style="font-size:.7rem;color:#a8aec8;margin:6px 0 4px;line-height:1.5">Zapíše se jako příjem – jednou, protože peníze opravdu přišly. Vozidlo z něj jen spočítá čistý náklad.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Částka (Kč)</div><input class="fi" id="vozPrCastka" inputmode="decimal" placeholder="200"></div>
      <div><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Datum</div><input class="fi" id="vozPrDatum" type="date" value="${dnes}"></div></div>
    <div style="margin-top:8px"><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Od koho</div><input class="fi" id="vozPrOd" maxlength="40" placeholder="Petr – cesta do práce"></div>
    <div style="margin-top:8px"><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Kam přišly peníze</div>${ffPenezenkaSelect('vozPrWal')}</div>
    <div style="margin-top:8px"><div style="font-size:.66rem;color:#a8aec8;margin-bottom:3px">Kategorie příjmu</div>
      <select class="fi" id="vozPrKat">${inc.map(c => `<option value="${_vozEsc(c.id)}"${vych && c.id === vych.id ? ' selected' : ''}>${_vozEsc((c.icon || '') + ' ' + c.name)}</option>`).join('')}</select></div>
    <button class="btn btn-primary" style="width:100%;margin-top:12px" onclick="vozPrispevekUloz('${_vozEsc(id)}')">💾 Uložit příspěvek</button></div>`;
}
function vozPrispevekUloz(id) {
  const castka = _vozCislo(document.getElementById('vozPrCastka')?.value);
  const datum = document.getElementById('vozPrDatum')?.value;
  const od = (document.getElementById('vozPrOd')?.value || '').trim().slice(0, 40);
  const catId = document.getElementById('vozPrKat')?.value || '';
  const wallet = document.getElementById('vozPrWal')?.value || '';
  if (!(castka > 0) || !datum || !catId) { if (typeof showToast === 'function') showToast('Vyplň částku, datum a kategorii'); return; }
  const v = vozidlaSeznam().find(x => x.id === id);
  const sub = 'Příspěvek na cestu';
  if (typeof ensureSubcat === 'function') ensureSubcat(catId, sub);
  //  S24 (v11.17, Milan: „v dashboardu není vidět připis"): transakce neměla peněženku,
  //  takže se nepřičetla k žádnému zůstatku. Nově se vybírá, kam peníze přišly.
  const tx = { id: (typeof uid === 'function') ? uid() : 'id' + Date.now(), type: 'income', name: 'Příspěvek na cestu' + (od ? ' – ' + od : ''),
    amount: castka, amt: castka, catId, category: catId, subcat: sub, date: datum, note: v ? v.nazev : '', vozPrispevek: { vozidloId: id, od } };
  if (wallet) tx.wallet = wallet;
  S.transactions = S.transactions || []; S.transactions.push(tx);
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('🤝 Příspěvek zapsán');
  vozidlaZavri(); vozidloDetail(id);
  if (typeof curPage !== 'undefined' && curPage === 'vozidla') renderVozidlaPage();
}
//  v12.70 (Milan: „v detailu nejdou rozkliknout (přepsat) příspěvky na cestu“): řádek příspěvku je tlačítko,
//  otevře úpravu data, částky a „od koho“ přímo v detailu (jako u tankování), nebo příspěvek smaže.
//  Příspěvek = příjmová transakce – úprava mění tu transakci (Transakce ji ukazují stejně).
let _vozPrUpravId = null;
function vozPrUprav(txId) { _vozPrUpravId = (_vozPrUpravId == txId) ? null : txId; vozidloDetail(_vozDetailId); }
function vozPrUlozUpravu(txId) {
  const D = (typeof S !== 'undefined') ? S : getData();
  const t = (D.transactions || []).find(x => x && x.id == txId); if (!t) return;
  const datum = document.getElementById('vozPrEDatum')?.value || '';
  const castka = _vozCislo(document.getElementById('vozPrECastka')?.value);
  const od = (document.getElementById('vozPrEOd')?.value || '').trim().slice(0, 40);
  if (!(castka > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(datum)) { if (typeof showToast === 'function') showToast('Vyplň datum a částku'); return; }
  const stara = parseFloat(t.amount || t.amt) || 0;
  if (Math.abs(stara - castka) > 0.004) { t.amount = castka; t.amt = castka; delete t.amtCZK; delete t.fxRef; delete t.fxRefDate; }   // přepočet kurzem až podle nové částky
  t.date = datum;
  const vid = (t.vozPrispevek && t.vozPrispevek.vozidloId) || _vozDetailId || '';
  const odPuv = (t.vozPrispevek && t.vozPrispevek.od) || '';
  t.vozPrispevek = { vozidloId: vid, od };
  //  název transakce se mění jen když je ve tvaru, který vytvořil formulář příspěvku
  if (!t.name || t.name === 'Příspěvek na cestu' || t.name === 'Příspěvek na cestu – ' + odPuv) t.name = 'Příspěvek na cestu' + (od ? ' – ' + od : '');
  _vozPrUpravId = null;
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('🤝 Příspěvek upraven');
  vozidloDetail(_vozDetailId); if (typeof renderVozidlaPage === 'function') renderVozidlaPage();
}
function vozPrSmaz(txId) {
  const D = (typeof S !== 'undefined') ? S : getData();
  const t = (D.transactions || []).find(x => x && x.id == txId); if (!t) return;
  if (typeof confirm === 'function' && !confirm(`Smazat příspěvek „${t.name || 'Příspěvek na cestu'}“ ${_vozKc(parseFloat(t.amount || t.amt) || 0)}?\n\nSmaže se i jeho příjmová transakce.`)) return;
  S.transactions = (S.transactions || []).filter(x => x !== t);
  _vozPrUpravId = null;
  if (typeof save === 'function') save();
  if (typeof showToast === 'function') showToast('🗑 Příspěvek smazán');
  vozidloDetail(_vozDetailId); if (typeof renderVozidlaPage === 'function') renderVozidlaPage();
}
Object.assign(window, { vozidloDetail, vozidloDetailZavri, vozPrispevekForm, vozPrispevekUloz, vozPrUprav, vozPrUlozUpravu, vozPrSmaz });


// ── S24 (v11.17): sdílené – výběr peněženky (výchozí z Nastavení, jinak první) ──
function ffPenezenkaSelect(id, vybrana) {
  const w = (typeof getWallets === 'function') ? getWallets() : ((S && S.wallets) || []);
  if (!w.length) return `<select class="fi" id="${id}"><option value="">– nejdřív si vytvoř peněženku –</option></select>`;
  const pref = vybrana || ((typeof _settings !== 'undefined' && _settings && _settings.defWallet) || '');
  const v = w.some(x => x.id === pref) ? pref : w[0].id;
  return `<select class="fi" id="${id}">${w.map(x => `<option value="${_vozEsc(x.id)}"${x.id === v ? ' selected' : ''}>${_vozEsc((x.icon || '💼') + ' ' + x.name)}</option>`).join('')}</select>`;
}
window.ffPenezenkaSelect = ffPenezenkaSelect;

// ── S24 (v11.17): blok 🚗 u příjmu „Příspěvek na cestu" v běžném formuláři transakce ──
let _prispForm = null;
function prispNaplnFormular(v) { _prispForm = v ? Object.assign({}, v) : null; }
function prispObnov(el) {
  if (_vozidla === null) { loadVozidla().then(() => { if (_vozidla !== null) tankObnov(); }); }   // v12.46: bez přihlášení se nenačte nic → nevolat znovu (jinak nekonečná smyčka a zamrzlá stránka)
  const voz = vozidlaSeznam();
  _prispForm = _prispForm || {};
  if (!_prispForm.vozidloId && voz.length) {
    let posl = ''; try { posl = localStorage.getItem('ff_vozidloPosl') || ''; } catch (e) {}
    _prispForm.vozidloId = voz.some(x => x.id === posl) ? posl : voz[voz.length - 1].id;
  }
  el.style.display = 'block';
  el.innerHTML = `<div style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px 12px">
    <div style="font-weight:700;font-size:.82rem;color:var(--text);margin-bottom:8px">🚗 Příspěvek na cestu <span style="font-weight:400;color:#a8aec8;font-size:.7rem">· propojí se s Vozidly</span></div>
    ${voz.length ? `<select class="fi" style="font-size:.82rem;margin-bottom:8px" onchange="prispPole('vozidloId',this.value)">
        ${voz.map(x => `<option value="${_vozEsc(x.id)}"${x.id === _prispForm.vozidloId ? ' selected' : ''}>${_vozEsc(_vozIkona(x) + ' ' + x.nazev)}</option>`).join('')}</select>`
      : '<div style="font-size:.74rem;color:#a8aec8;margin-bottom:8px">Zatím nemáš vozidlo – příspěvek se uloží i tak.</div>'}
    <input class="fi" style="font-size:.82rem" maxlength="40" placeholder="Od koho (nepovinné)" value="${_vozEsc(_prispForm.od || '')}" oninput="prispPole('od',this.value)">
  </div>`;
}
function prispPole(k, v) { _prispForm = _prispForm || {}; _prispForm[k] = v; }
function prispZFormulare(catId, sub) {
  if (!PRISP_RE.test(sub || '')) return null;
  const f = _prispForm || {};
  const o = { vozidloId: String(f.vozidloId || '') };
  const od = String(f.od || '').trim().slice(0, 40); if (od) o.od = od;
  return o;
}
Object.assign(window, { prispNaplnFormular, prispObnov, prispPole, prispZFormulare, prispevekVozidlo });

// ══════════════════════════════════════════════════════
//  S24 (v11.22, Milan: „vizuály – voda u vody, benzinka u tankování"):
//  malé ilustrace do záhlaví karet Měřidel (vozidla, energie a voda).
//  Ploché SVG, bez externích obrázků – funguje offline i v tisku.
// ══════════════════════════════════════════════════════
function ffIlustrace(typ, vel) {
  vel = vel || 44;
  const g = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const ram = (id, a, b, obsah) => `<svg viewBox="0 0 48 48" width="${vel}" height="${vel}" style="flex-shrink:0;border-radius:12px" role="img" aria-hidden="true">${g(id, a, b)}<rect width="48" height="48" rx="12" fill="url(#${id})"/>${obsah}</svg>`;
  const u = 'i' + Math.random().toString(36).slice(2, 7);
  switch (typ) {
    case 'voda': return ram(u, '#38bdf8', '#1d4ed8',
      `<path d="M24 9c5 7 10 12.5 10 18a10 10 0 0 1-20 0c0-5.5 5-11 10-18z" fill="#e0f2fe"/>
       <path d="M18.5 28.5a5.5 5.5 0 0 0 5.5 5.5" stroke="#38bdf8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
       <path d="M8 40c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0" stroke="#bae6fd" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    case 'elektrina': return ram(u, '#fde047', '#f59e0b',
      `<path d="M27 7 13 27h9l-3 14 15-21h-9l2-13z" fill="#fff7d6" stroke="#b45309" stroke-width="1.4" stroke-linejoin="round"/>`);
    case 'plyn': return ram(u, '#fb923c', '#dc2626',
      `<path d="M24 8c2 6 9 9 9 18a9 9 0 0 1-18 0c0-5 3-7 4-11 1 3 2 4 3 5 1-4 1-8 2-12z" fill="#ffedd5"/>
       <path d="M24 24c2 3 4 4 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#60a5fa"/>`);
    case 'teplo': return ram(u, '#f87171', '#9f1239',
      `${[12, 18, 24, 30, 36].map(x => `<rect x="${x - 2}" y="15" width="4" height="20" rx="2" fill="#ffe4e6"/>`).join('')}
       <rect x="9" y="33" width="30" height="3" rx="1.5" fill="#fecdd3"/>
       <path d="M17 12c1-2-1-3 0-5M24 12c1-2-1-3 0-5M31 12c1-2-1-3 0-5" stroke="#fecdd3" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
    case 'elektro': return ram(u, '#34d399', '#0f766e',
      `<rect x="12" y="10" width="16" height="28" rx="3" fill="#d1fae5"/><rect x="15" y="14" width="10" height="7" rx="1.5" fill="#0f766e"/>
       <path d="M21 25l-4 6h4l-1 5 5-7h-4l1-4z" fill="#059669"/><path d="M28 18h4a3 3 0 0 1 3 3v10a2 2 0 0 0 4 0V16" stroke="#d1fae5" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    case 'pumpa': case 'auto': case 'motorka': case 'dodavka': return ram(u, '#4ade80', '#15803d',
      `<rect x="11" y="10" width="17" height="29" rx="3" fill="#dcfce7"/><rect x="14" y="14" width="11" height="8" rx="1.5" fill="#15803d"/>
       <rect x="9" y="37" width="21" height="3" rx="1.5" fill="#bbf7d0"/>
       <path d="M28 17l5 4v13a2.5 2.5 0 0 0 5 0V22l-3-4" stroke="#dcfce7" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
       <path d="M19.5 26c1.6 2.2 2.6 3.2 2.6 4.6a2.6 2.6 0 0 1-5.2 0c0-1.4 1-2.4 2.6-4.6z" fill="#15803d"/>`);
    default: return ram(u, '#94a3b8', '#475569',
      `<circle cx="24" cy="26" r="13" fill="#e2e8f0"/><path d="M24 26l7-6" stroke="#475569" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="26" r="2.4" fill="#475569"/>`);
  }
}
window.ffIlustrace = ffIlustrace;
