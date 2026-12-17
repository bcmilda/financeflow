// FinanceFlow · smoke test · v12.73 (S30) · Milan 25. 11.: platba opakované šablony z notifikace (±7 dní)
// „🔁 Je to platba šablony X“ a nový typ v Podezřelých „🔁 Platba šablony“. Negativní kontrola: na v12.72 padá.
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const grab = (src, n) => { const i = src.search(new RegExp('function ' + n + '\\(')); if (i < 0) throw new Error('není ' + n); let d = 0; for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && --d === 0) return src.slice(i, k + 1) + '\n'; } };
const ib = R('inbox.js', '../js/inbox.js'), pr = R('premium.js', '../js/premium.js'), dp = R('duplicates.js', '../js/duplicates.js');

const mkS = () => ({
  sablony: [
    { id: 's1', name: 'Netflix', type: 'expense', amount: 299, freq: 'monthly', den: 15, auto: true, catId: 'zab', posledniZapis: '2026-11' },
    { id: 's2', name: 'Pojištění auta', type: 'expense', amount: 4800, freq: 'yearly', prvni: '2025-11-28', auto: true, catId: 'auto', zapsanoDo: '2026-11-24' },
    { id: 's3', name: 'Nájem', type: 'expense', amount: 9000, freq: 'monthly', den: 1, auto: true, catId: 'byd', posledniZapis: '2026-11' },
  ],
  transactions: [
    { id: 'a1', name: 'Netflix', type: 'expense', amount: 299, amt: 299, date: '2026-11-15', catId: 'zab', note: 'Auto-šablona: Netflix', wallet: 'w0' },
    { id: 'x1', name: 'Lidl', type: 'expense', amount: 299, amt: 299, date: '2026-10-01', catId: 'jidlo' },
  ],
  uiCfg: {},
});
const mkC = S => {
  const C = { S, getData: () => S, ffDnes: () => '2026-11-25', uid: () => 'n' + (++C._n), _n: 0, sablonaCastka: s => s.amount, sablonaDoTx: () => {}, presunPar: () => [],
    document: { getElementById: id => ({ ib_wal_k: { value: 'w1' }, ib_pay_k: { value: 'card' } })[id] || null },
    _inbox: { k: { postedAt: 5 } }, save: () => { C.ulozeno = (C.ulozeno || 0) + 1; }, showToast: m => { C.toast = m; }, inboxRender: () => {}, renderPage: () => {},
    _inboxStav: async (id, v) => { C.stav = v; }, _inboxDupyVyrid: async () => {}, inboxTypPlatby: () => '', window: {} };
  vm.createContext(C);
  vm.runInContext(grab(pr, 'ffKotvaVyskyty') + 'const SABLONA_KOTVA = ["weekly","biweekly","quarterly","yearly"];\n' + grab(pr, 'sablonaZapisTx')
    + 'const INBOX_SABLONA_DNI = 7;\n' + ['_ibDny', '_ibPosun', 'inboxSablonaShoda', '_ibDatum'].map(n => grab(ib, n)).join('') + 'async ' + grab(ib, 'inboxSablonaSpojit')
    + 'this.shoda = inboxSablonaShoda; this.spojit = inboxSablonaSpojit;', C);
  return C;
};

(async () => {
  try {
    // A) zaplaceno PO splatnosti: šablona zapsala 15. 11., notifikace 19. 11.
    let S = mkS(), C = mkC(S);
    let p = { type: 'expense', amount: 299, date: '2026-11-19', bank: 'KB' };
    let sh = C.shoda(p, S, '2026-11-25');
    t('po splatnosti: najde zapsanou platbu šablony Netflix', sh && sh.druh === 'zapsana' && sh.tx.id === 'a1' && sh.nazev === 'Netflix', sh && sh.druh);
    t('8 dní od splatnosti už ne (±7)', C.shoda({ type: 'expense', amount: 299, date: '2026-11-23' }, S, '2026-11-25') === null);
    t('jiná částka (310) ne, ±1 Kč ano', C.shoda({ type: 'expense', amount: 310, date: '2026-11-16' }, S, '2026-11-25') === null && !!C.shoda({ type: 'expense', amount: 299.9, date: '2026-11-16' }, S, '2026-11-25'));
    C.inboxRozpoznej = () => p;
    vm.runInContext('inboxRozpoznej = this.inboxRozpoznej;', C);
    await C.spojit('k');
    const a1 = S.transactions.find(x => x.id === 'a1');
    t('spojení: platba dostane skutečné datum, peněženku a typ platby, nová nevznikne', a1.date === '2026-11-19' && a1.wallet === 'w1' && a1.payType === 'card' && a1.zNotifikace && S.transactions.length === 2, a1);
    t('notifikace označena jako spárovaná s tou platbou', C.stav && C.stav.stav === 'sparovano' && C.stav.txId === 'a1');
    t('podruhé se už nenabízí (má zNotifikace)', C.shoda(p, S, '2026-11-25') === null);

    // B) zaplaceno PŘEDEM: roční pojištění splatné 28. 11., notifikace 25. 11. (dnes)
    S = mkS(); C = mkC(S);
    p = { type: 'expense', amount: 4800, date: '2026-11-25', bank: 'KB' };
    sh = C.shoda(p, S, '2026-11-25');
    t('předem: najde roční šablonu se splatností 28. 11.', sh && sh.druh === 'ceka' && sh.nazev === 'Pojištění auta' && sh.splatnost === '2026-11-28', sh);
    C.inboxRozpoznej = () => p; vm.runInContext('inboxRozpoznej = this.inboxRozpoznej;', C);
    await C.spojit('k');
    const nova = S.transactions[S.transactions.length - 1], s2 = S.sablony[1];
    t('zapíše se jako platba šablony se skutečným datem 25. 11.', nova.name === 'Pojištění auta' && nova.date === '2026-11-25' && nova.note === 'Auto-šablona: Pojištění auta' && nova.amount === 4800 && nova.wallet === 'w1', nova);
    t('splatnost 28. 11. vyřízená (zapsanoDo), v den splatnosti se nezapíše', s2.zapsanoDo === '2026-11-28');
    vm.runInContext(grab(pr, 'sablonaKotvaKZapisu') + 'this.kz = sablonaKotvaKZapisu;', C);
    t('28. 11. automatický zápis nic nezapíše', C.kz(s2, '2026-11-28', S.transactions).length === 0 && C.kz(s2, '2027-11-28', S.transactions).join() === '2027-11-28');

    // C) měsíční předem: nájem 1. 12., zaplaceno 28. 11.
    S = mkS(); C = mkC(S);
    p = { type: 'expense', amount: 9000, date: '2026-11-28' };
    sh = C.shoda(p, S, '2026-11-28');
    t('měsíční předem: nájem se splatností 1. 12.', sh && sh.druh === 'ceka' && sh.splatnost === '2026-12-01', sh);
    C.inboxRozpoznej = () => p; vm.runInContext('inboxRozpoznej = this.inboxRozpoznej;', C);
    await C.spojit('k');
    t('prosinec u nájmu označen jako zapsaný (posledniZapis)', S.sablony[2].posledniZapis === '2026-12');
  } catch (e) { bad++; console.log('❌ šablona z notifikace:', e.message); }

  t('Doručené: tlačítko „🔁 Je to platba šablony X“ a vysvětlení', /onclick="inboxSablonaSpojit\('\$\{esc\(id\)\}'\)">🔁 Je to platba šablony \$\{esc\(sh\.nazev\)\}/.test(ib) && /Vypadá to na platbu opakované šablony/.test(ib));
  t('automatický zápis nepřepíše zapsanoDo zpět na dnešek', /if\(!\(s\.zapsanoDo && s\.zapsanoDo>dnes\)\) s\.zapsanoDo=dnes;/.test(pr));

  // D) Podezřelé: šablona × jiná platba do 7 dní
  try {
    const C = { fmt: x => String(x), S: { uiCfg: {} }, window: {} }; vm.createContext(C);
    vm.runInContext('const DUP_CONFIG = { FUZZY_DAYS: 5, NAME_SIM_THR: 0.72, NAME_DAYS: 5, SABLONA_DAYS: 7, IGNORE_CATS: [] };\nfunction nameSim(){return 0}\n' + grab(dp, 'dupZeSablony') + grab(dp, 'dupPorovnej') + 'this.f = dupPorovnej;', C);
    const a = { type: 'expense', date: '2026-11-15', catId: 'zab', name: 'Netflix', note: 'Auto-šablona: Netflix' };
    const b = { type: 'expense', date: '2026-11-19', catId: 'jine', name: 'NETFLIX.COM' };
    const r = C.f(a, b, 299, 299);
    t('šablona 15. 11. × notifikace 19. 11. (jiná kategorie) = 🔁 Platba šablony, 74 %', r && r.type === 'sablona' && r.score === 0.74 && /Netflix/.test(r.reason) && /4 dny/.test(r.reason), r);
    t('8 dní už ne', C.f(a, Object.assign({}, b, { date: '2026-11-23' }), 299, 299) === null);
    t('dvě platby téže šablony nejsou duplikát', C.f(a, Object.assign({}, a, { date: '2026-12-15' }), 299, 299) === null);
    t('stejný den a kategorie zůstává přesný duplikát', C.f(a, Object.assign({}, b, { date: '2026-11-15', catId: 'zab' }), 299, 299).type === 'exact');
  } catch (e) { bad++; console.log('❌ duplicity:', e.message); }
  t('Podezřelé: štítek a filtr 🔁 Šablona', /sablona: \['🔁', 'Platba šablony', 'var\(--debt\)'\]/.test(dp) && /chip\('sablona', '🔁 Šablona'\)/.test(dp));

  console.log(bad ? `❌ ${bad} chyb, ${ok} OK` : `✅ vše OK (${ok})`);
  process.exit(bad ? 1 : 0);
})();
