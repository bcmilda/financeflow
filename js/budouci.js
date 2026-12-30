// FinanceFlow · v13.23 · budouci.js · 2026-12-23
//  S25 (v11.44): datum v MÍSTNÍM čase. Dřív toISOString() (UTC) → místní půlnoc vyšla jako
//  předchozí den: „Zaznamenat“ zapsalo platbu o den dřív a platba splatná 1. se kontrolovala
//  proti předchozímu měsíci. _bDen čte „RRRR-MM-DD“ jako místní den (ne UTC půlnoc).
const _bIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const _bDen = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
// ══════════════════════════════════════════════════════
//  BUDOUCÍ PLATBY – FinanceFlow v6.50
//  TODO-058 · Zdroje: šablony + narozeniny + cíle + dluhy
// ══════════════════════════════════════════════════════

const BUDOUCI_HORIZON_DAYS = 90; // výchozí horizont zobrazení

let _budouciHorizon = 90; // 30 | 60 | 90 | 180 | 365

// ── Generuj budoucí platby ze všech zdrojů ──
// S17.25 (Milan): volitelný 3. parametr `fromDate` – umožňuje získat plán i ZPĚTNĚ od zvoleného
// data (např. od 1. dne měsíce), ne jen od dneška. Používá Finanční radar pro plný sloupec
// „Budoucí platby" za celý měsíc. Bez parametru se chová přesně jako dřív.
function budouciGetAll(D, horizonDays, fromDate) {
  D = D || getData();
  const today   = fromDate ? new Date(fromDate) : new Date(); today.setHours(0,0,0,0);
  const horizon = new Date(today.getTime() + horizonDays * 86400000);
  const items   = [];

  // ── 1. OPAKOVANÉ ŠABLONY ──
  (D.sablony || []).forEach(s => {
    if (s.type === 'income') return; // jen výdaje + převody
    if (s.endDate && new Date(s.endDate) < today) return;

    const freq = s.freq || 'monthly';
    const den  = s.den  || 1;
    //  S23: jednorázová platba má vlastní datum; hotová se už nezobrazuje.
    let occurrences;
    if (freq === 'once') {
      const od = _bDen(s.onceDate);
      occurrences = (s.done || !od || od < today || od > horizon) ? [] : [od];
    } else occurrences = budouciGetOccurrences(freq, den, today, horizon, s.prvni);   // v12.19: první splatnost

    const isTransfer = s.type === 'transfer';
    // S12.1l: u přesunu doplň cílovou peněženku do popisku „→ Spoření"
    let walletToName = '';
    if(isTransfer && s.walletTo){
      const w = (D.wallets||[]).find(x=>x.id===s.walletTo);
      walletToName = w ? (w.icon? w.icon+' ':'')+w.name : '';
    }
    occurrences.forEach(date => {
      items.push({
        id:       `sablona-${s.id}-${_bIso(date)}`,
        source:   'sablona',
        icon:     isTransfer ? '↔️' : '🔄',
        name:     s.name,
        amount:   (typeof sablonaCastka === 'function' ? sablonaCastka(s, _bIso(date)) : s.amount) || 0,   // S28 (v12.17): rozpis záloh
        date:     date,
        dateStr:  _bIso(date),
        note:     isTransfer
                    ? (walletToName ? '→ '+walletToName : 'přesun') + ' · ' + (FREQ_LABELS[freq]||freq)
                    : (FREQ_LABELS[freq] || freq),
        color:    isTransfer ? 'var(--bank)' : 'var(--expense)',
        isTransfer: isTransfer,
        catId:    s.catId,
        auto:     s.auto,
        ...(s.debtId ? { sablonaDebtId: s.debtId } : {}),   // v13.03 (audit A3): šablona Dluh/Splátka
      });
    });
  });

  // ── 2. NAROZENINY (letošní + příští rok pokud v horizontu) ──
  (D.birthdays || []).forEach(b => {
    if (!b.month || !b.day) return;
    [today.getFullYear(), today.getFullYear() + 1].forEach(year => {
      const date = new Date(year, b.month - 1, b.day);
      date.setHours(0,0,0,0);
      if (date >= today && date <= horizon) {
        const daysTo = Math.round((date - today) / 86400000);
        items.push({
          id:      `bday-${b.id}-${year}`,
          source:  'bday',
          icon:    typeof bdayDruh === 'function' ? bdayDruh(b).ikona : '🎂',   // v12.11: druh (narozeniny / svátek / výročí)
          name:    `${typeof bdayDruh === 'function' ? bdayDruh(b).nazev : 'Narozeniny'} – ${b.name}`,
          amount:  b.gift || 0,
          date,
          dateStr: _bIso(date),
          note:    daysTo === 0 ? '🎉 Dnes!' : `za ${daysTo} dní`,
          color:   'var(--bank)',
          bdayId:  b.id,
        });
      }
    });
  });

  // ── 3. FINANČNÍ CÍLE – měsíční vklady ──
  (D.wishes || []).filter(w => w.isGoal && w.monthlyTarget > 0).forEach(goal => {
    // Generuj budoucí měsíční vklady do deadlinu nebo horizontu
    const deadlineDate = goal.deadline ? new Date(goal.deadline) : null;
    const goalEnd = deadlineDate && deadlineDate < horizon ? deadlineDate : horizon;

    let cur = new Date(today.getFullYear(), today.getMonth() + 1, 1); // začni od příštího 1.
    while (cur <= goalEnd) {
      items.push({
        id:      `goal-${goal.id}-${_bIso(cur)}`,
        source:  'goal',
        icon:    goal.icon || '🎯',
        name:    `Spoření – ${goal.name}`,
        amount:  goal.monthlyTarget,
        date:    new Date(cur),
        dateStr: _bIso(cur),
        note:    deadlineDate ? `deadline ${fmtD(goal.deadline)}` : 'měsíční vklad',
        color:   'var(--income)',
        goalId:  goal.id,
      });
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
  });

  // ── 4. SPLÁTKY DLUHŮ ──
  //  v13.03 (audit A3): splátka byla 2× – výskyt šablony Dluh/Splátka (s.debtId) i nezaplacená splátka z kalendáře
  //  půjčky. Když má půjčka v daném měsíci výskyt šablony, splátka z kalendáře se v tom měsíci vynechá.
  const _sablonaMesic = new Set(items.filter(i => i.sablonaDebtId).map(i => i.sablonaDebtId + '|' + i.dateStr.slice(0, 7)));
  const _zdvojena = (debtId, date) => _sablonaMesic.has(debtId + '|' + _bIso(date).slice(0, 7));
  (D.debts || []).forEach(debt => {
    if (!debt.remaining || debt.remaining <= 0) return;
    const payment = debt.payment || 0;
    if (!payment) return;

    // Projdi schedule nebo generuj měsíčně
    if (debt.schedule && debt.schedule.length) {
      debt.schedule.forEach(sch => {
        if (sch.paid) return;
        const date = _bDen(sch.date); if (!date) return;
        if (date >= today && date <= horizon && !_zdvojena(debt.id, date)) {
          items.push({
            id:     `debt-${debt.id}-${sch.date}`,
            source: 'debt',
            icon:   '🏦',
            name:   `Splátka – ${debt.name}`,
            amount: sch.payment || payment,
            date,
            dateStr: _bIso(date),
            note:   debt.creditor || '',
            color:  'var(--expense)',
            debtId: debt.id,
          });
        }
      });
    } else {
      // Fallback: generuj měsíčně od příštího měsíce
      const freq = debt.freq || 'monthly';
      const den  = 1;
      budouciGetOccurrences(freq, den, today, horizon).forEach(date => {
        if (_zdvojena(debt.id, date)) return;
        items.push({
          id:     `debt-${debt.id}-${_bIso(date)}`,
          source: 'debt',
          icon:   '🏦',
          name:   `Splátka – ${debt.name}`,
          amount: payment,
          date,
          dateStr: _bIso(date),
          note:   debt.creditor || '',
          color:  'var(--expense)',
          debtId: debt.id,
        });
      });
    }
  });

  // ── 5. KREDITNÍ KARTY (v12.95): nejbližší lhůty bez úroku – čerpání + splatnost ──
  if (typeof kartySplatkyBudouci === 'function') {
    kartySplatkyBudouci(D, _bIso(today), _bIso(horizon)).forEach(k => {
      const date = _bDen(k.datum); if (!date) return;
      items.push({
        id:     `karta-${k.wallet.id}-${k.datum}`,
        source: 'karta',
        icon:   '💳',
        name:   `${k.wallet.autoPlatba ? '🤖 Automatická platba kreditky' : 'Splátka kreditky'} – ${k.wallet.name}`,   // v12.98
        amount: k.castka,
        date,
        dateStr: k.datum,
        note:   k.poSplatnosti ? '⚠️ po splatnosti – hrozí úrok' : 'do konce lhůty bez úroku',
        color:  'var(--expense)',
        walletId: k.wallet.id,
      });
    });
  }

  // Seřadit dle data
  items.sort((a, b) => a.date - b.date);
  return items;
}

// Generuje data výskytu pravidelné platby v horizontu
function budouciGetOccurrences(freq, den, from, to, prvni) {
  const dates = [];
  const today = new Date(from); today.setHours(0,0,0,0);
  //  S28 (v12.19, Milan): čtvrtletní / roční / týdenní šablona s první splatností → výskyty od ní
  //  (dřív od dneška: roční pojistka se ukazovala „za rok od dneška“, ne ve skutečném měsíci).
  if (prvni && typeof ffKotvaVyskyty === 'function' && ['weekly', 'biweekly', 'quarterly', 'yearly'].includes(freq))
    return ffKotvaVyskyty(freq, prvni, _bIso(today), _bIso(to)).map(_bDen);

  //  S23 (Milan): jednorázová platba – jediný výskyt k uloženému datu.
  if (freq === 'once') return dates;   // výskyt doplní volající z s.onceDate
  if (freq === 'weekly') {
    let cur = new Date(today.getTime() + 7 * 86400000);
    while (cur <= to) { dates.push(new Date(cur)); cur = new Date(cur.getTime() + 7 * 86400000); }
  } else if (freq === 'biweekly') {
    let cur = new Date(today.getTime() + 14 * 86400000);
    while (cur <= to) { dates.push(new Date(cur)); cur = new Date(cur.getTime() + 14 * 86400000); }
  } else if (freq === 'monthly') {
    //  S28 (v12.18, FIX-498, Milan: „Proč tam je taková chyba? Oprav ji.“): od v6.49 se VŽDY vynechal
    //  nejbližší výskyt – počítadlo měsíce se před první platbou zvýšilo o jeden navíc (28. 10., den 15 →
    //  první výskyt 15. 12., listopad chyběl; 10. 10. → 15. 11., chyběl říjen). Projevilo se všude, kde
    //  se čtou budoucí platby: Budoucí platby, Radar (Do výplaty, 30/60/90), Příští měsíc, Kalkulačky.
    //  Teď se jde od tohoto měsíce a bere se každý výskyt po dnešku. Den 29.–31. v kratším měsíci =
    //  poslední den měsíce (dřív 31. 11. → 1. 12., takže listopad chyběl a prosinec byl dvakrát).
    let y = today.getFullYear(), m = today.getMonth();
    for (let i = 0; i < 25; i++) {
      const d = new Date(y, m, Math.min(den, new Date(y, m + 1, 0).getDate())); d.setHours(0,0,0,0);
      if (d > to) break;
      if (d > today) dates.push(d);
      if (++m > 11) { m = 0; y++; }
    }
  } else if (freq === 'quarterly') {
    let cur = new Date(today.getFullYear(), today.getMonth() + 3, den);
    while (cur <= to) {
      if (cur > today) dates.push(new Date(cur));
      cur = new Date(cur.getFullYear(), cur.getMonth() + 3, den);
    }
  } else if (freq === 'yearly') {
    let cur = new Date(today.getFullYear(), today.getMonth(), den);
    cur.setFullYear(cur.getFullYear() + 1);
    while (cur <= to) {
      if (cur > today) dates.push(new Date(cur));
      cur = new Date(cur.getFullYear() + 1, cur.getMonth(), cur.getDate());
    }
  }
  return dates;
}

// ══════════════════════════════════════════════════════
//  RENDER
// ══════════════════════════════════════════════════════
function renderBudouci() {
  const el = document.getElementById('budouciContent'); if (!el) return;
  const D    = getData();
  const items = budouciGetAll(D, _budouciHorizon);

  // Součty dle zdroje
  const totalExp   = items.filter(i => i.source !== 'goal').reduce((s, i) => s + i.amount, 0);
  const totalGoals = items.filter(i => i.source === 'goal').reduce((s, i) => s + i.amount, 0);
  const totalAll   = totalExp + totalGoals;

  // Skupiny dle týdnů/měsíců
  const groups = budouciGroupByMonth(items);

  const horizonBtns = [
    { days: 30,  label: '30 dní' },
    { days: 60,  label: '60 dní' },
    { days: 90,  label: '3 měs.' },
    { days: 180, label: '6 měs.' },
    { days: 365, label: '1 rok'  },
  ];

  el.innerHTML = `
    <!-- Přepínač horizontu -->
    <div style="display:flex;gap:4px;margin-bottom:16px;background:var(--surface2);border-radius:12px;padding:4px;border:1px solid var(--border)">
      ${horizonBtns.map(b => `
        <button onclick="budouciSetHorizon(${b.days})"
          style="flex:1;padding:8px 0;border:none;border-radius:9px;font-size:.76rem;font-weight:${_budouciHorizon===b.days?'700':'500'};cursor:pointer;transition:all .15s;
            background:${_budouciHorizon===b.days?'var(--surface)':'transparent'};
            color:${_budouciHorizon===b.days?'var(--text)':'var(--text3)'};
            box-shadow:${_budouciHorizon===b.days?'0 1px 4px rgba(0,0,0,.18)':'none'}">
          ${b.label}
        </button>`).join('')}
    </div>

    <!-- Souhrnné karty -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.1rem;font-weight:800;font-family:Syne,sans-serif;color:var(--expense)">${fmtB(totalExp)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Výdaje & splátky</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.1rem;font-weight:800;font-family:Syne,sans-serif;color:var(--income)">${fmtB(totalGoals)}</div>
        <div style="font-size:.7rem;color:var(--text3)">Plánované spoření</div>
      </div>
      <div style="background:var(--surface2);border-radius:12px;padding:12px;text-align:center;border:1px solid var(--border)">
        <div style="font-size:1.1rem;font-weight:800;font-family:Syne,sans-serif">${items.length}</div>
        <div style="font-size:.7rem;color:var(--text3)">Událostí celkem</div>
      </div>
    </div>

    <!-- Legenda zdrojů -->
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;font-size:.74rem">
      <span>🔄 Šablony</span>
      <span>🎂 Narozeniny</span>
      <span>🎯 Cíle</span>
      <span>🏦 Splátky</span>
    </div>

    <!-- Timeline skupiny dle měsíce -->
    ${!items.length
      ? `<div class="empty" style="padding:36px">
          <div class="ei">📭</div>
          <div class="et">Žádné plánované platby</div>
          <div style="font-size:.78rem;color:var(--text3);margin-top:6px">Přidej opakované šablony, narozeniny nebo finanční cíle</div>
         </div>`
      : groups.map(g => budouciRenderGroup(g)).join('')}
  `;
}

function budouciSetHorizon(days) {
  _budouciHorizon = days;
  renderBudouci();
}

// Seskupení položek po měsících
function budouciGroupByMonth(items) {
  const map = {};
  items.forEach(item => {
    const key = item.dateStr.slice(0, 7); // YYYY-MM
    if (!map[key]) map[key] = { key, label: budouciMonthLabel(item.date), items: [], total: 0 };
    map[key].items.push(item);
    map[key].total += item.amount;
  });
  return Object.values(map);
}

function budouciMonthLabel(date) {
  const now = new Date(); now.setHours(0,0,0,0);
  const thisM = now.getMonth(), thisY = now.getFullYear();
  const m = date.getMonth(), y = date.getFullYear();
  if (y === thisY && m === thisM) return `${CZ_M[m]} ${y} · tento měsíc`;
  if (y === thisY && m === thisM + 1) return `${CZ_M[m]} ${y} · příští měsíc`;
  return `${CZ_M[m]} ${y}`;
}

function budouciRenderGroup(group) {
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today.getTime() + 86400000);
  const week = new Date(today.getTime() + 7 * 86400000);

  const rows = group.items.map(item => {
    const daysTo = Math.round((item.date - today) / 86400000);
    const isToday = daysTo === 0;
    const isSoon  = daysTo <= 7;

    let urgencyStyle = '';
    if (isToday)     urgencyStyle = 'border-left:3px solid var(--income);background:rgba(74,222,128,.04);';
    else if (isSoon) urgencyStyle = 'border-left:3px solid var(--debt);';

    const daysLabel = isToday ? '<span style="color:var(--income);font-weight:700">Dnes</span>'
      : daysTo === 1 ? '<span style="color:var(--debt);font-weight:600">Zítra</span>'
      : daysTo <= 7  ? `<span style="color:var(--debt);font-size:.72rem">za ${daysTo} dní</span>`
      : `<span style="font-size:.72rem;color:var(--text3)">${new Date(item.date).toLocaleDateString('cs-CZ',{day:'numeric',month:'short'})}</span>`;

    const sourceLink = item.source === 'sablona' ? `onclick="showPage('sablony')"` :
                       item.source === 'bday'    ? `onclick="showPage('narozeniny')"` :
                       item.source === 'goal'    ? `onclick="showPage('narozeniny')"` :
                       item.source === 'debt'    ? `onclick="showPage('dluhy')"` :
                       item.source === 'karta'   ? `onclick="showPage('penezenky')"` : '';

    return `
      <div class="tx-table-row" style="${urgencyStyle}padding:11px 14px;margin-bottom:6px;border-radius:10px;cursor:${sourceLink?'pointer':''}" ${sourceLink}>
        <div style="font-size:1.3rem;flex-shrink:0;margin-right:2px">${item.icon}</div>
        <div style="flex:1;min-width:0;margin-left:10px">
          <div style="font-weight:600;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}</div>
          <div style="font-size:.74rem;color:var(--text3);margin-top:2px;display:flex;align-items:center;gap:8px">
            ${daysLabel}
            ${item.note ? `<span>· ${item.note}</span>` : ''}
            ${item.auto === false ? `<span style="color:var(--text3)">· manuální</span>` : ''}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;margin-left:10px">
          ${item.amount > 0
            ? `<div style="font-weight:700;font-size:.92rem;color:${item.color}">${item.isTransfer ? '↔ ' : (item.source === 'goal' ? '+' : '−')}${fmtB(item.amount)}</div>`
            : `<div style="font-size:.8rem;color:var(--text3)">bez odhadu</div>`}
          <div style="font-size:.68rem;color:var(--text3);text-transform:uppercase;letter-spacing:.04em">${budouciSourceLabel(item.source)}</div>
          ${(c => c ? `<div style="margin-top:4px;display:flex;justify-content:flex-end">${c}</div>` : '')(budouciPayControl(item, today))}
        </div>
      </div>`;   // v13.05 (audit A10): štítek Zaplaceno / Nezaplaceno pod částkou – vpravo vedle ní na telefonu přetékal
  }).join('');

  const monthTotal = group.items.filter(i => i.source !== 'goal').reduce((s,i)=>s+i.amount,0);
  const monthGoals = group.items.filter(i => i.source === 'goal').reduce((s,i)=>s+i.amount,0);

  return `
    <div style="margin-bottom:20px">
      <!-- Hlavička měsíce -->
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding:0 2px">
        <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text3)">${group.label}</div>
        <div style="font-size:.76rem;color:var(--text2);display:flex;gap:10px">
          ${monthTotal > 0 ? `<span style="color:var(--expense)">−${fmtB(monthTotal)}</span>` : ''}
          ${monthGoals > 0 ? `<span style="color:var(--income)">+${fmtB(monthGoals)}</span>` : ''}
        </div>
      </div>
      ${rows}
    </div>`;
}

// S17.8 (Milan): stav platby se ODVOZUJE ze seznamu transakcí, netlačí se „Zaplaceno" naslepo.
// Prvek se ukazuje JEN u plateb s odhadem, jen v aktuálním měsíci a až PO datu splatnosti.
// Budoucí měsíce nemají žádné tlačítko (nedávalo smysl a hrozila duplicita).
// FIX-281 (S20): rozpad nazvu na slova. Bez diakritiky, aby „Nájem" a „najem"
//   byly totéž – lidi píší obojak. Slova kratší než 2 znaky zahazujeme
//   (spojky, iniciály), jinak by „v“ nebo „a“ dělaly náhodné shody.
function _budouciWords(s) {
  return (s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/).filter(w => w.length >= 2);
}

// FIX-281: shoda na CELÁ SLOVA, ne podreťazec. Do v10.16 se porovnávalo
//   `tn.includes(nm) || nm.includes(tn)`, takže kratší název byl podreťazcem
//   delšího a „Voda" se označila jako zaplacená kvůli „Vodafone".
//   Ověřené fálesné shody: Voda→Vodafone, Nájem→Nájemné garáž,
//   Plyn→Plynulá jízda, Auto→Autolékárna.
//   Zároveň musí dál fungovat legitimní „Nájem" ↔ „Nájem srpen"
//   a „ČEZ" ↔ „ČEZ Prodej", proto ne úplná shoda, ale podmnožina slov.
function _budouciNameMatch(a, b) {
  const wa = _budouciWords(a), wb = _budouciWords(b);
  if (!wa.length || !wb.length) return false;
  const [short, long] = wa.length <= wb.length ? [wa, wb] : [wb, wa];
  return short.every(w => long.indexOf(w) >= 0);
}

// FIX-281: ČÁSTKA. Do v10.16 se neporovnávala vůbec – nájem 15 000 se tvářil
//   jako zaplacený i tehdy, když jsi zaplatil zálohu 500 se stejným názvem.
//   Tolerance 25 % (zálohy za energie kolísají) a minimálně 50 Kč, aby
//   drobné položky neselhávaly na pár korunách. Neznámá částka nerozhoduje.
function _budouciAmtMatch(expected, actual) {
  if (!(expected > 0) || !(actual > 0)) return true;
  return Math.abs(expected - actual) <= Math.max(0.25 * Math.max(expected, actual), 50);
}

function budouciIsPaid(item, D, exact) {
  D = D || getData();
  const dateStr = _bIso(item.date);
  const ym = dateStr.slice(0, 7);
  const nm = (item.name || '').trim();
  if (!nm) return false;
  return (D.transactions || []).some(t => {
    if (!t || t.splitParent) return false;
    //  v12.02: splátka půjčky = transakce navázaná na tutéž půjčku v témže měsíci (název se liší: „Splátka: …“)
    if (item.debtId && t.debtId === item.debtId && !t.debtCeka) return exact ? (t.date === dateStr) : ((t.date || '').slice(0, 7) === ym);
    const tn = (t.name || '').trim();
    if (!tn) return false;
    // Vydajovou polozku nemuze „zaplatit" prijem se stejnym nazvem
    if (!item.isTransfer && t.type === 'income') return false;
    if (!_budouciNameMatch(tn, nm)) return false;
    // Castka pres txCZK – transakce muze byt v cizi mene (SKILL 20)
    const tAmt = (typeof txCZK === 'function') ? txCZK(t, D) : (t.amount || t.amt || 0);
    if (!_budouciAmtMatch(item.amount, tAmt)) return false;
    // exact = shoda i na konkrétní den výskytu (pro budoucí/týdenní, ať se neoznačí sousední)
    return exact ? (t.date === dateStr) : ((t.date || '').slice(0, 7) === ym);
  });
}
function budouciPayControl(item, today) {
  //  v12.95: kreditka se splácí přesunem na kartu – po splátce položka zmizí sama (žádné „Zapsat výdaj“)
  if (!(item.amount > 0 && item.source !== 'goal' && item.source !== 'bday' && item.source !== 'karta')) return '';
  if (typeof viewingUid !== 'undefined' && viewingUid) return '';
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const sameMonth = item.date.getFullYear() === now.getFullYear() && item.date.getMonth() === now.getMonth();
  if (!sameMonth) return '';                 // jen aktuální měsíc, budoucí měsíce bez ovladače
  const due = new Date(item.date); due.setHours(0, 0, 0, 0);
  const badge = (bg, col, txt) => `<span style="flex-shrink:0;margin-left:8px;padding:2px 8px;border-radius:6px;background:${bg};color:${col};font-size:.7rem;font-weight:700;white-space:nowrap">${txt}</span>`;

  if (due > now) {
    // S17.8 (Milan): splatnost TENTO měsíc, ale ještě NENASTALA. Zaplaceno jen když je
    // opravdu zapsaná transakce přesně k tomuto dni (auto-vytváření), jinak Nezaplaceno.
    // Žádné tlačítko – nebudeme pobízet k zápisu platby, která ještě není splatná.
    return budouciIsPaid(item, getData(), true)
      ? badge('var(--income-bg)', 'var(--income)', '✓ Zaplaceno')
      : badge('var(--surface3)', 'var(--text3)', 'Nezaplaceno');
  }
  // splatnost už nastala – shoda na úrovni měsíce (i off-day ruční platba)
  if (budouciIsPaid(item, getData(), false)) return badge('var(--income-bg)', 'var(--income)', '✓ Zaplaceno');
  // po splatnosti a chybí → nabídni zapsání (předvyplní transakci)
  return `<button type="button" onclick="event.stopPropagation();budouciMarkPaid('${encodeURIComponent(item.name)}',${item.amount},${item.isTransfer ? 1 : 0},'${_bIso(item.date)}','${item.debtId || ''}')"
      title="Není zaznamenáno – zapsat jako transakci"
      style="flex-shrink:0;margin-left:8px;padding:3px 9px;border-radius:6px;border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.10);color:var(--debt);font-size:.7rem;font-weight:700;cursor:pointer;white-space:nowrap">Zaznamenat</button>`;
}

// S17.6 (Milan): budoucí platby jsou dnes jen PROJEKCE (nic se nezapisuje po dosažení data).
// „✓ Zaplaceno" = poloautomat: otevře standardní modal transakce s předvyplněnou částkou,
// názvem, datem a typem (výdaj/přesun) – uživatel jen potvrdí. Žádný tichý zápis na pozadí.
// Plná automatizace (auto-materializace v den splatnosti) je zapsaná jako TODO-190.
function budouciMarkPaid(nameEnc, amount, isTransfer, dateStr, debtId) {
  if (typeof viewingUid !== 'undefined' && viewingUid) return;
  const name = decodeURIComponent(nameEnc);
  if (typeof openAddTx !== 'function') { if(typeof showToast==='function') showToast('Nelze otevřít formulář'); return; }
  openAddTx();
  setTimeout(() => {
    try {
      if (isTransfer && typeof setTxType === 'function') setTxType('transfer');
      //  v12.02: splátka půjčky → režim Dluh/Splátka s vybranou půjčkou (sníží Zbývá, naváže se)
      else if (debtId && typeof setTxType === 'function') { setTxType('debt'); const ds = document.getElementById('txDebtId'); if (ds) ds.value = debtId; }
      else if (typeof setTxType === 'function') setTxType('expense');
      const nm = document.getElementById('txName'); if (nm) nm.value = name;
      const am = document.getElementById('txAmt'); if (am) am.value = amount;
      const dt = document.getElementById('txDate'); if (dt && dateStr) dt.value = dateStr;
      if (typeof updateTxCzkField === 'function') updateTxCzkField();
      if (typeof updateTxConverter === 'function') updateTxConverter();
    } catch(e) { if(typeof ffChyba==='function')ffChyba(e,'budouci:budouciMarkPaid');}
  }, 120);
  if (typeof showToast === 'function') showToast('📝 Zkontroluj a ulož transakci');
}

function budouciSourceLabel(source) {
  return source === 'sablona' ? 'šablona' :
         source === 'bday'    ? 'narozeniny' :
         source === 'goal'    ? 'spoření' :
         source === 'debt'    ? 'splátka' :
         source === 'karta'   ? 'kreditka' : source;
}
