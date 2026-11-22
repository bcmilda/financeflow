// FinanceFlow · smoke test · v12.55 (S29) · Deník jako kniha: listy, úkolníček s přepisem, dlužníček, hledání, vzhledy, uložení
// Negativní kontrola: na v12.54 padá (denik-kniha.js neexistuje).
const vm = require('vm'), fs = require('fs'), path = require('path');
const najdi = (...c) => c.map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
const R = (...c) => { const p = najdi(...c); if (!p) throw new Error('chybí ' + c[0]); return fs.readFileSync(p, 'utf8'); };
let ok = 0, bad = 0; const t = (n, c, i) => { c ? ok++ : (bad++, console.log('❌', n, i === undefined ? '' : JSON.stringify(i))); };
const kn = R('denik-kniha.js', '../js/denik-kniha.js'), pj = R('projects.js', '../js/projects.js'), ap = R('app.js', '../js/app.js'), html = R('app.html', '../app.html');
const RD = Date;
const TX = [];
const C = { console, Math, Object, Array, String, Number, Date: RD, CZ_M: ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'],
  getTx: (m, y) => TX.filter(x => +x.date.slice(0, 4) === y && +x.date.slice(5, 7) - 1 === m), incSum: a => a.filter(x => x.type === 'income').reduce((s, x) => s + x.amount, 0), expSum: a => a.filter(x => x.type === 'expense').reduce((s, x) => s + x.amount, 0) };
vm.createContext(C); vm.runInContext(kn.replace(/^const (KNIHA_\w+|_kn\w+|KN_IKO) =/gm, 'var $1 =').replace(/^let /gm, 'var '), C);

console.log('── úkolníček: přepis do dalšího měsíce ──');
const U = [{ id: 'a', text: 'Povinné ručení', od: '2026-09', hotovo: null }, { id: 'b', text: 'Zrušit předplatné', od: '2026-10', hotovo: '2026-11-06' }, { id: 'c', text: 'Dárky', od: '2026-11', hotovo: null }, { id: 'd', text: 'Budoucí', od: '2027-01', hotovo: null }];
const st = (ym) => C.knihaUkolyMesice(U, ym, '2026-11').map(x => x.u.id + ':' + x.stav + ':' + x.kolikrat).join(' ');
t('běžící měsíc: nesplněné jsou otevřené a nesou, pokolikáté se přepsaly; hotový je odškrtnutý', st('2026-11') === 'a:otevreny:2 c:otevreny:0 b:hotovo:1', st('2026-11'));
t('minulý měsíc: tehdy nesplněný úkol je „přepsáno dál“ (i ten, co se splnil až v listopadu)', st('2026-10') === 'a:preneseno:1 b:preneseno:0', st('2026-10'));
t('další měsíc: nesplněné se přepíšou samy, splněný už ne', st('2026-12') === 'a:otevreny:3 c:otevreny:1', st('2026-12'));
t('úkol není na stránce měsíce před svým založením', st('2026-08') === '' && !st('2026-12').includes('d:'));
t('popisek přepisu: poprvé nic, pak podruhé / potřetí / už N×', C.knihaKolikrat(1) === '' && C.knihaKolikrat(2) === ' · podruhé' && C.knihaKolikrat(3) === ' · potřetí' && C.knihaKolikrat(5) === ' · už 5×');
t('měsíc ve 2. pádě (přepsáno z listopadu, ne „z listopad“)', /přepsáno z \$\{KNIHA_MES_2P\[/.test(kn) && C.KNIHA_MES_2P[10] === 'listopadu' && C.KNIHA_MES_2P.length === 12);

console.log('── dlužníček ──');
const d = { castka: 5000, splatky: [{ d: '2026-11-14', kc: 1500 }, { d: '2026-12-01', kc: 700.5 }] };
t('zbývá = půjčeno − splátky v libovolné výši (5 000 − 1 500 − 700,50)', C.knihaDluhZbyva(d) === 2799.5 && C.knihaDluhSplaceno(d) === 2200.5, C.knihaDluhZbyva(d));
t('přeplacení nejde do minusu', C.knihaDluhZbyva({ castka: 1000, splatky: [{ kc: 1500 }] }) === 0);
t('splátka se ořízne na zbytek dluhu', /kc: Math\.round\(Math\.min\(kc, zb\) \* 100\) \/ 100/.test(kn));
t('půjčky z karty Půjčky se jen ukazují (S.debts se nemění) a vedou na stránku Půjčky', /\(D\.debts \|\| \[\]\)\.filter\(d => d && \(Number\(d\.remaining\) \|\| 0\) > 0\)/.test(kn) && /showPage\('dluhy'\)/.test(kn) && !/S\.debts\s*=|\.debts\.push/.test(kn));

console.log('── listování, obsah, hledání ──');
t('za posledním listem začíná další měsíc, před prvním končí předchozí', JSON.stringify([C.knihaDalsiList(5, 1, 6), C.knihaDalsiList(0, -1, 6), C.knihaDalsiList(2, 1, 6)]) === '[{"list":0,"mesic":1},{"list":5,"mesic":-1},{"list":3,"mesic":0}]');
t('listy: Měsíc, Čísla, Úkolníček, Dlužníček, (od v12.56 Vybarvování, Obálky), Vyhodnocení, Kronika', /^mesic,(tyden,(utraty,)?)?cisla,ukoly,dluhy,(barvy,obalky,)?konec,kronika$/.test(C.KNIHA_LISTY.map(l => l.id).join()));
TX.push({ type: 'income', amount: 30000, date: '2026-10-08' }, { type: 'expense', amount: 21000, date: '2026-10-12' }, { type: 'expense', amount: 500, date: '2026-11-03' });
const K = C.knihaDataZ({ mesice: { '2026-12': { predsevzeti: 'Dárky do šesti tisíc' }, '2026-11': { dny: { 14: 'Oběd venku, zbytečné' }, volna: 'Zimní pneumatiky' } }, ukoly: { x: { id: 'x', text: 'Koupit pneumatiky', od: '2026-11' } } });
const O = C.knihaObsahRoku({}, 2026, new RD(2026, 10, 14), K);
t('obsah roku: říjen zbylo 9 000, listopad probíhá, prosinec rozepsaný, leden prázdný', O[9].stav === 'hotovo' && O[9].saldo === 9000 && O[10].stav === 'probiha' && O[11].stav === 'budouci' && O[11].zapsano === true && O[0].stav === 'prazdny', [O[9], O[10], O[11], O[0]]);
t('data z Firebase (objekt místo pole) se převedou na pole', Array.isArray(K.ukoly) && K.ukoly.length === 1 && Array.isArray(K.dluhy));
const H = C.knihaHledej(K, 'PNEUMATIKY').map(x => x.kde + '@' + x.ym + '>' + x.list).join(' | ');
t('hledání bez ohledu na velikost písmen a diakritiku, výsledek ví, na který list skočit', H === 'Volná stránka@2026-11>ukoly | Úkol@null>ukoly' && C.knihaHledej(K, 'zbytecne')[0].kde === '14. den' && C.knihaHledej(K, 'x').length === 0, H);

console.log('── vzhled ──');
t('původní vzhled „Starobylá kniha“ zůstal a je výchozí', C.knihaCfgZ({}).skin === 'starobyla' && C.KNIHA_SKINY.starobyla.nazev === 'Starobylá kniha' && /#f3ead2/.test(C.KNIHA_SKINY.starobyla.bg));
t('šest vzhledů papíru, šest písem, sedm barev písma', Object.keys(C.KNIHA_SKINY).length === 6 && Object.keys(C.KNIHA_PISMA).length === 6 && Object.keys(C.KNIHA_INK).length === 7);
t('neznámá hodnota v nastavení spadne na výchozí', (c => c.skin === 'starobyla' && c.pismo === 'caveat' && c.ink === 'modra' && c.mic === true)(C.knihaCfgZ({ kniha: { skin: 'xx', pismo: 'yy', ink: 'zz' } })));
t('tmavý papír má světlé písmo', C.KNIHA_SKINY.nocni.tmavy === true && /b\[sk\.tmavy \? 1 : 0\]/.test(kn));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const papir = { starobyla: '#eee2c3', sesit: '#f7f5ee', ctverecek: '#f6f6f1', tecky: '#faf8f2', kraft: '#d9c19a', nocni: '#1b1f2b' };
const slabe = []; Object.keys(papir).forEach(s => Object.keys(C.KNIHA_INK).forEach(i => { const k = kontrast(C.KNIHA_INK[i].b[C.KNIHA_SKINY[s].tmavy ? 1 : 0], papir[s]); if (k < 4.5) slabe.push(s + '/' + i + ' ' + k.toFixed(2)); }));
t('každá barva písma je na každém papíře čitelná (kontrast aspoň 4,5 : 1)', slabe.length === 0, slabe);

console.log('── zapojení do appky ──');
t('renderDenik předává tři části knize a bez ní kreslí jako dřív', /knihaRender\(el,\{mesic:_spread,cisla:_cisla,kronika:_kronika(,vydaje:_vydaje,hodnoceni:_hodnoceni)?\},D,m,y\)/.test(pj) && /else el\.innerHTML=_hlava\+`<div class="denik-book">\$\{_spread\}\$\{_cisla\}<\/div>`\+(_vydaje\+)?_kronika(\+_hodnoceni)?;/.test(pj));
t('S.kniha se ukládá na všech čtyřech místech (jinak by se tiše nesynchronizovala)', (ap.match(/kniha:\s*S\.kniha\s*\|\|\s*\{\}/g) || []).length === 3 && /'pristiCfg','kniha','uiCfg'\]/.test(ap));
t('zápisky jsou osobní – do výřezu pro partnera se nedostanou', !/zap\('kniha'\)|kniha:\s*mv\.kniha/.test(ap));
t('skript je v app.html za trackerem', /js\/tracker\.js\?v=[0-9a-f]{16}"[^\n]*\n<script src="js\/denik-kniha\.js\?v=[0-9a-f]{16}"/.test(html));
t('v náhledu cizích dat se nic nezapisuje', (kn.match(/knihaJenCteni\(\)\) return/g) || []).length >= 8);
t('tažení prstem nelistuje nad poli, grafy a vodorovně posuvným obsahem', /tg === 'INPUT' \|\| tg === 'TEXTAREA' \|\| tg === 'SELECT' \|\| tg === 'CANVAS'/.test(kn) && /e\.scrollWidth > e\.clientWidth \+ 8/.test(kn) && (/Math\.abs\(dx\) >= 70 && Math\.abs\(dx\) > Math\.abs\(dy\) \* 2\.2/.test(kn) || /Math\.abs\(dx\) > 12 && Math\.abs\(dx\) > Math\.abs\(dy\) \* 1\.4/.test(kn)));   // v12.64: list jde za prstem
t('mikrofon: česky, jen když ho prohlížeč umí a je zapnutý', /r\.lang = 'cs-CZ'/.test(kn) && /!knihaCfg\(\)\.mic \|\| !knihaMicUmi\(\)\) return ''/.test(kn));

console.log(`\n${bad ? '❌' : '✅'} v12.55: ${ok} OK, ${bad} chyb`);
process.exit(bad ? 1 : 0);
