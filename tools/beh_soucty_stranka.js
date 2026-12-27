// FinanceFlow · v13.23 · beh_soucty_stranka.js · 2026-12-23
//  Část, která běží v prohlížeči (spouští ji beh_soucty.py). Vymyšlená data z beh_soucty_data.json.
//  Varianta změní ZÁPIS, ne skutečnost: přesun tam a zpět, rozdělená účtenka, vyrovnání. Čísla se proto nesmí hnout.
async (varianta) => {
  const cekej = ms => new Promise(r => setTimeout(r, ms));
  S.curMonth = 11; S.curYear = 2026;
  S.projects = [{ id: 'prj', name: 'Zkušební projekt', budget: 50000, color: '#06b6d4' }];
  const kc = S.wallets.filter(x => !x.currency || x.currency === 'CZK'), a = kc[0].id, b = kc[1].id;
  const kat = S.categories.find(c => c.type === 'expense');
  const mesice = [[2026, 11], [2026, 10], [2026, 9], [2026, 8], [2026, 5], [2025, 11]];
  const den = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const tx = o => S.transactions.push(Object.assign({ amt: o.amount, category: o.catId, subcat: '' }, o));
  mesice.forEach(([y, m], i) => tx({ id: 'R' + i, name: 'Zkušební obchod', amount: 1000, type: 'expense', date: den(y, m, 11), catId: kat.id, wallet: a, projectId: 'prj' }));
  if (varianta === 'rozdelena') mesice.forEach((_, i) => {
    const r = S.transactions.find(t => t.id === 'R' + i); Object.assign(r, { splitId: 'sp' + i, splitParent: true, rcptSplit: true });
    [700, 300].forEach((c, j) => tx({ id: `R${i}c${j}`, name: r.name, amount: c, type: 'expense', date: r.date, catId: kat.id, splitId: 'sp' + i, splitParent: false, rcptCast: true, projectId: 'prj' })); });
  if (varianta === 'presuny') mesice.forEach(([y, m], i) => [[a, b], [b, a]].forEach(([z, na], n) => {
    const o = { name: 'Převod', amount: 33333, date: den(y, m, 12), transferId: `T${i}${n}`, catId: 'transfer' };
    tx(Object.assign({}, o, { id: `T${i}${n}o`, type: 'expense', wallet: z })); tx(Object.assign({}, o, { id: `T${i}${n}i`, type: 'income', wallet: na })); }));
  if (varianta === 'vyrovnani') mesice.forEach(([y, m], i) => ['expense', 'income'].forEach(typ =>
    tx({ id: 'V' + i + typ, name: 'Vyrovnání', amount: 22222, type: typ, date: den(y, m, 13), isBalancing: true, catId: '' })));
  if (window.rebuildTransferCatIds) rebuildTransferCatIds();
  if (window.ffTxIndexZrus) ffTxIndexZrus();

  // grafy na plátně: zapíše se, co se kreslí (texty i souřadnice)
  let kresby = {}; const P = CanvasRenderingContext2D.prototype;
  ['fillText', 'lineTo', 'arc', 'fillRect', 'roundRect', 'bezierCurveTo'].forEach(n => { const puv = P[n]; if (!puv) return;
    P[n] = function (...x) { const id = String((this.canvas && this.canvas.id) || '?').replace(/id\d{10,}\w*/, 'id'); (kresby[id] = kresby[id] || []).push(n + ':' + x.map(v => typeof v === 'number' ? Math.round(v) : v).join(',')); return puv.apply(this, x); }; });
  const out = {};
  const snimek = (id, klic) => { const p = document.getElementById('page-' + id); if (!p) return;
    //  Dashboard → Poslední transakce je seznam (přesun v něm být má) → zvlášť, ať se kontroluje zbytek stránky
    const posl = p.querySelector('#recentTxList'); if (posl && posl.innerText.trim()) { out['Poslední transakce'] = posl.innerText.split('\n').map(x => x.trim()).filter(Boolean); posl.innerHTML = ''; }
    out[klic] = p.innerText.split('\n').map(x => x.replace(/\s+/g, ' ').replace(/\d{1,2}:\d{2}:\d{2}/, 'čas').trim()).filter(Boolean)
      .concat(Object.entries(kresby).map(([k, v]) => `GRAF ${k}: ${v.join(' ')}`)); };
  // jen přepínače zobrazení, nic, co ukládá
  const PREPINAC = /^(\w*[sS]witch\w*|\w*Tab|\w*SetTab|setCalMode|obrazSetWin|statSetCatMode|\w*SetWin|\w*SetPeriod|set\w*Period|\w*Obdobi|grafy\w*)\(/;
  const ids = [...document.querySelectorAll('.page')].map(p => p.id.replace('page-', '')).filter(x => x !== 'admin');
  for (const id of ids) {
    kresby = {}; try { showPage(id); } catch (e) { out[id] = ['PÁD ' + e.message]; continue; }
    await cekej(260); snimek(id, id);
    const kde = [...new Set([...document.querySelectorAll('#page-' + id + ' [onclick]')].map(e => e.getAttribute('onclick').trim()).filter(o => PREPINAC.test(o)))].slice(0, 16);
    for (const o of kde.concat(kde.slice(0, 1))) {
      const el = [...document.querySelectorAll('#page-' + id + ' [onclick]')].find(e => e.getAttribute('onclick').trim() === o); if (!el) continue;
      kresby = {}; try { el.click(); } catch (e) { continue; } await cekej(140); snimek(id, id + ' › ' + o.slice(0, 44)); }
  }
  return out;
}
