// FinanceFlow · v13.30 · ai.js · 2026-12-29
//  AI RÁDCE
// ══════════════════════════════════════════════════════
// Worker URL – sem doplňte URL po vytvoření Workeru
const WORKER_URL = 'https://misty-limit-0523.bc-milda.workers.dev';

let _aiChatHistory = [];

function renderAiPage() {
  const banner = document.getElementById('aiKeyBanner'); if(!banner) return;
  const isLoggedIn = window._currentUser && !window._currentUser.isAnonymous;
  if(isLoggedIn) {
    banner.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--income-bg);border:1px solid rgba(74,222,128,.3);border-radius:10px;font-size:.8rem;color:var(--text2)">
      <span style="font-size:1.1rem">✅</span>
      <span>AI rádce aktivní · Přihlášen jako <strong>${window._currentUser.email||'uživatel'}</strong></span>
    </div>`;
    // Spusť proaktivní kontrolu
    setTimeout(()=>aiProactiveCheck(), 1000);
  } else {
    banner.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--debt-bg);border:1px solid rgba(251,191,36,.3);border-radius:10px;font-size:.8rem;color:var(--text2)">
      <span style="font-size:1.1rem">⚠️</span>
      <span>AI rádce vyžaduje přihlášení přes Google. <strong>Přihlaste se</strong> v Nastavení.</span>
    </div>`;
    //  v13.16 (TODO-425): rychlá kontrola z pravidel nepotřebuje AI ani přihlášení
    const _al = document.getElementById('aiProactiveAlert');
    if (_al && typeof rychlaKontrolaHTML === 'function') _al.innerHTML = rychlaKontrolaHTML(getData(), S.curMonth, S.curYear);
  }
}

async function getAuthToken() {
  if(!window._currentUser || window._currentUser.isAnonymous) return null;
  try {
    return await window._currentUser.getIdToken();
  } catch(e) {
    return null;
  }
}

async function callClaude(userMessage, systemExtra='') {
  const token = await getAuthToken();
  if(!token) {
    addAiMsg('assistant', '⚠️ Pro AI rádce se musíte přihlásit přes Google účet.');
    return null;
  }
  const ctx = buildFinanceContext();
  //  v12.49 (audit S29 A5): volající (chat, rychlé akce, tip) vkládali kontext do zprávy a tady se přidal podruhé
  //  → každý dotaz platil dvojí vstup. Kontext jde do zprávy právě jednou.
  const _bezCtx = String(userMessage || '').split(ctx).join('').trim();
  const messages = [
    ..._aiChatHistory.slice(-6),   // v13.03 (Milan): kratší historie – 3 poslední otázky a odpovědi (dřív 5), chat levnější
    { role: 'user', content: `${ctx}\n\n${_bezCtx}` }
  ];
  try {
    const res = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ type: 'chat', payload: { messages } })
    });
    if(!res.ok) {
      const err = await res.json().catch(()=>({}));
      addAiMsg('assistant', `❌ Chyba: ${err.error||'Nepodařilo se připojit k AI'}`);
      return null;
    }
    const data = await res.json();
    return data.content?.[0]?.text || '(prázdná odpověď)';
  } catch(e) {
    addAiMsg('assistant', '❌ Nepodařilo se připojit k AI serveru. Zkontrolujte připojení.');
    return null;
  }
}
function buildFinanceContext(){
  const D = getData();
  const txs = getTx(S.curMonth, S.curYear, D);
  const inc = incSum(txs), exp = expSum(txs), bal = inc-exp;
  let pm=S.curMonth-1, py=S.curYear; if(pm<0){pm=11;py--;}
  const prev = getTx(pm,py,D), pExp=expSum(prev), pInc=incSum(prev);

  // Kategorie
  const expCats = (D.categories||[]).filter(c=>c.type==='expense'||c.type==='both');
  const catBreakdown = expCats.map(cat=>{
    const amt = getActual(cat.id,null,S.curMonth,S.curYear,D);
    return amt>0 ? `${cat.icon}${cat.name}: ${fmt(amt)} Kč` : '';
  }).filter(Boolean).join(', ');

  // Saldo 6 měsíců
  const saldoHistory = [];
  for(let i=5;i>=0;i--){
    let m=S.curMonth-i, y=S.curYear; if(m<0){m+=12;y--;}
    const t=getTx(m,y,D);
    saldoHistory.push(`${CZ_M[m].slice(0,3)}: ${fmt(incSum(t)-expSum(t))} Kč`);
  }

  // Dluhy
  const debts = D.debts||[];
  const totalDebt = debts.reduce((a,d)=>a+d.remaining,0);
  //  S28 (v12.31, audit bod 8): stejný výpočet jako skóre a Měsíční report (rozpis splátek, splacené = 0)
  const monthlyPayments = typeof computeMonthlyDebtPayments==='function' ? computeMonthlyDebtPayments(D) : debts.reduce((a,d)=>{
    const freq=d.freq||'monthly';
    return a+(freq==='weekly'?(d.payment||0)*4.33:freq==='biweekly'?(d.payment||0)*2.17:(d.payment||0));
  },0);
  const debtDetails = debts.map(d=>`${d.name}: ${fmt(d.remaining)} Kč @ ${d.interest}% p.a.`).join(', ');

  // Peněženky
  const wallets = D.wallets||[];
  //  v12.49 (audit S29 A1): w.balance je POČÁTEČNÍ zůstatek „ke dni“ v měně peněženky – bez transakcí a bez kurzu
  //  (10 000 Kč + 500 € = „10 500 Kč“). AI teď dostane skutečný dnešní zůstatek v Kč jako Peněženky a Dashboard.
  const _wZ = w => (typeof walletBalanceCZK==='function') ? walletBalanceCZK(w.id, D) : (w.balance||0);
  const walletTotal = wallets.reduce((a,w)=>a+_wZ(w),0);
  const savWallets = wallets.filter(w=>w.type==='savings'||w.type==='investment');
  const savTotal = savWallets.reduce((a,w)=>a+_wZ(w),0);

  // Projekty
  const projects = (D.projects||[]).filter(p=>!p.closed);
  const projDetails = projects.map(p=>{
    const ptxs = getProjectTxs(p.id, D);   // v13.23: rozdělená účtenka jednou
    const pspent = ptxs.filter(t=>t.type==='expense'&&!t.transferId).reduce((a,t)=>a+txCZK(t,D),0);  // FIX-252/A
    return `${p.name}: utraceno ${fmt(pspent)} Kč${p.budget?'/rozpočet '+fmt(p.budget)+' Kč':''}`;
  }).join(', ');

  // Finanční skóre
  const score = computeFinancialScore(D);
  const dsti = monthlyPayments && incSum(getTx(S.curMonth,S.curYear,D)) > 0
    ? Math.round(monthlyPayments/incSum(getTx(S.curMonth,S.curYear,D))*100) : 0;

  // Účtenky
  const receipts = S.receipts||[];
  const receiptSummary = receipts.length > 0
    ? `Naskenováno ${receipts.length} účtenek, celkem ${fmt(receipts.reduce((a,r)=>a+(r.total||0),0))} Kč`
    : 'Žádné naskenované účtenky';

  // Bankbook
  const bankBal = computeBank(D);

  return `=== FINANČNÍ PROFIL UŽIVATELE (${CZ_M[S.curMonth]} ${S.curYear}) ===

PŘÍJMY A VÝDAJE:
- Příjmy tento měsíc: ${fmt(inc)} Kč
- Výdaje tento měsíc: ${fmt(exp)} Kč  
- Saldo: ${fmt(bal)} Kč
- Minulý měsíc: příjmy ${fmt(pInc)} Kč, výdaje ${fmt(pExp)} Kč
- Trend výdajů: ${pExp>0?Math.round((exp-pExp)/pExp*100):0}%

VÝDAJE DLE KATEGORIÍ:
${catBreakdown||'žádné transakce'}

SALDO POSLEDNÍCH 6 MĚSÍCŮ:
${saldoHistory.join(' | ')}

DLUHY A PŮJČKY:
- Celkový dluh: ${fmt(totalDebt)} Kč (${debts.length} závazků)
- Měsíční splátky: ${fmt(Math.round(monthlyPayments))} Kč
- DSTI (zatížení příjmu): ${dsti}%
${debtDetails ? '- Detail: '+debtDetails : ''}

ÚSPORY A PENĚŽENKY:
- Kumulované úspory (bank): ${fmt(bankBal)} Kč
- Celkem v peněženkách: ${fmt(walletTotal)} Kč
- Spořicí/investiční: ${fmt(savTotal)} Kč

FINANČNÍ SKÓRE: ${score.total}/100 (${score.grade.label}) – na škále 0–310: ${score.rawTotal}/${score.rawMax}
${score.components.map(c=>`- ${c.label.replace(/^\S+\s/,'')}: ${c.avail?`${c.score}/${c.max}`:'zatím nezměřeno'}`).join('\n')}

AKTIVNÍ PROJEKTY: ${projects.length > 0 ? projDetails : 'žádné'}

ÚČTENKY: ${receiptSummary}

${aiPredpocty(D, walletTotal)}

POČET TRANSAKCÍ: ${txs.length} tento měsíc`;
}

//  v12.49 (audit S29 A4): rychlé akce chtěly po AI počítat (úroky, rezerva, strategie splácení) – jazykový model se
//  v aritmetice plete. Čísla spočítá aplikace a AI je jen komentuje (stejné pravidlo jako AI komentář reportu).
function aiSporeniFV(mesicne, rocniPct, let_) {       // budoucí hodnota pravidelného měsíčního vkladu, měsíční úročení
  const r = rocniPct / 100 / 12, n = let_ * 12;
  return Math.round(r ? mesicne * (Math.pow(1 + r, n) - 1) / r : mesicne * n);
}
function aiPredpocty(D, walletTotal) {
  const r = [];
  //  průměrné výdaje za 3 dokončené měsíce
  let s = 0, k = 0;
  for (let i = 1; i <= 3; i++) { let m = S.curMonth - i, y = S.curYear; while (m < 0) { m += 12; y--; } const e = expSum(getTx(m, y, D), D); if (e > 0) { s += e; k++; } }
  const prumVyd = k ? s / k : 0;
  if (prumVyd > 0) {
    const mes = walletTotal / prumVyd, ch3 = Math.max(0, 3 * prumVyd - walletTotal), ch6 = Math.max(0, 6 * prumVyd - walletTotal);
    r.push(`- Průměrné měsíční výdaje (poslední ${k} dokončené měsíce): ${fmt(Math.round(prumVyd))} Kč`);
    r.push(`- Rezerva: peněženky ${fmt(Math.round(walletTotal))} Kč = ${(Math.round(mes * 10) / 10).toString().replace('.', ',')} měsíce výdajů. Do 3měsíční rezervy chybí ${fmt(Math.round(ch3))} Kč, do 6měsíční ${fmt(Math.round(ch6))} Kč.`);
    if (ch3 > 0) r.push(`- Doplnění 3měsíční rezervy: ${fmt(Math.ceil(ch3 / 6))} Kč měsíčně po 6 měsíců, nebo ${fmt(Math.ceil(ch3 / 12))} Kč měsíčně po 12 měsíců.`);
    r.push(`- Finanční nezávislost (25× roční výdaje): ${fmt(Math.round(prumVyd * 12 * 25))} Kč`);
  }
  r.push('- Spoření (měsíční vklad → naspořeno za 1 / 3 / 5 / 10 let): ' + [500, 1000, 2000].map(v =>
    [3, 5].map(p => `${fmt(v)} Kč při ${p} %: ${[1, 3, 5, 10].map(l => fmt(aiSporeniFV(v, p, l))).join(' / ')} Kč`).join('; ')).join('; '));
  try {
    if (typeof _payoffSim === 'function' && (D.debts || []).filter(d => d.remaining > 0).length >= 2) {
      const a = _payoffSim('avalanche', 0), b = _payoffSim('snowball', 0);
      if (a && b) r.push(`- Splácení dluhů beze změny splátek: Avalanche (nejvyšší úrok první) ${a.months} měsíců, úroky celkem ${fmt(a.totalInterest)} Kč; Sněhová koule (nejmenší dluh první) ${b.months} měsíců, úroky ${fmt(b.totalInterest)} Kč; rozdíl na úrocích ${fmt(Math.abs(b.totalInterest - a.totalInterest))} Kč.`);
    }
  } catch (e) { if(typeof ffChyba==='function')ffChyba(e,'ai:aiPredpocty');}
  return 'PŘEDPOČÍTÁNO APLIKACÍ (tato čísla používej tak, jak jsou; sám nic nepřepočítávej ani nedopočítávej):\n' + r.join('\n');
}
window.aiPredpocty = aiPredpocty; window.aiSporeniFV = aiSporeniFV;

function addAiMsg(role, text) {
  const log = document.getElementById('aiChatLog'); if(!log) return;
  const div = document.createElement('div');
  div.className = `ai-msg ai-msg-${role}`;
  //  v12.49 (audit S29 A6): nejdřív escapovat, až potom tučné písmo a odrážky. Dřív šel text AI i vlastní zpráva do
  //  innerHTML tak, jak přišel – název kategorie nebo dluhu s HTML (i od partnera ve sdílení) by prohlížeč vykonal.
  const _e = (typeof escHtml === 'function') ? escHtml : (x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  div.innerHTML = _e(String(text == null ? '' : text))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3}\s+(.+)$/gm, '<div style="font-weight:700;font-size:.9rem;margin:8px 0 4px;color:var(--text)">$1</div>')
    .replace(/^[-•]\s+(.+)$/gm, '<li style="margin-left:16px;margin-bottom:2px">$1</li>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

async function sendAiChat() {
  const inp = document.getElementById('aiChatInput');
  const msg = inp.value.trim(); if(!msg) return;
  inp.value = '';
  addAiMsg('user', msg);
  const ctx = buildFinanceContext();
  const log = document.getElementById('aiChatLog');
  const thinking = document.createElement('div');
  thinking.className = 'ai-msg ai-msg-thinking';
  thinking.textContent = '✦ Analyzuji tvá data...';
  log.appendChild(thinking); log.scrollTop = log.scrollHeight;
  const btn = document.getElementById('aiSendBtn'); btn.disabled=true; btn.textContent='...';
  const reply = await callClaude(`${ctx}\n\nOtázka uživatele: ${msg}`);
  log.removeChild(thinking); btn.disabled=false; btn.textContent='Odeslat';
  if(reply) { _aiChatHistory.push({role:'user',content:msg},{role:'assistant',content:reply}); addAiMsg('assistant',reply); }
}

function clearAiChat() {
  _aiChatHistory = [];
  const log = document.getElementById('aiChatLog'); if(!log) return;
  log.innerHTML = '<div class="ai-msg ai-msg-assistant">💬 Chat vymazán. Na co se chceš zeptat?</div>';
}

function aiExportChat() {
  const log = document.getElementById('aiChatLog'); if(!log) return;
  const messages = [...log.querySelectorAll('.ai-msg')].map(m=>{
    const isUser = m.classList.contains('ai-msg-user');
    return (isUser ? 'Vy: ' : 'AI: ') + m.innerText;
  }).join('\n\n---\n\n');
  const blob = new Blob([messages], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='financeflow-ai-chat-'+(typeof ffDnes === 'function' ? ffDnes() : new Date().toISOString().slice(0, 10))+'.txt';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

async function aiQuick(type) {
  const ctx = buildFinanceContext();
  const score = computeFinancialScore(getData());
  const receipts = S.receipts||[];

  const prompts = {
    analyze: `${ctx}

Proveď detailní analýzu výdajů za ${CZ_M[S.curMonth]}. Struktura odpovědi:
1. **Celkové hodnocení** – jak si vedu vs minulý měsíc
2. **Největší výdaje** – top 3 kategorie s čísly
3. **Zvýšené výdaje** – co vzrostlo více než 10% (potraviny, restaurace, atd.)
4. **Pozitivní trendy** – co se zlepšilo
5. **Doporučení** – 2 konkrétní akce na tento měsíc`,

    savings: `${ctx}

Navrhni 5 konkrétních způsobů jak ušetřit. Pro každý tip uveď:
- Co přesně změnit
- Kolik ušetřím v Kč/měsíc
- Jak to udělat (konkrétní kroky)

Také zjisti: Mám dostatečnou finanční rezervu? Kolik měsíců výdajů mám naspořeno? Kolik bych měl/a měsíčně odkládat pro 3měsíční rezervu?`,

    budget: `${ctx}

Zkontroluj můj rozpočet a odpověz na:
1. Jsem na cestě k překročení rozpočtu tento měsíc?
2. Které kategorie jsou rizikové?
3. **Predikce**: Při současném tempu výdajů – za kolik dní/měsíců budu v mínusu?
4. Co konkrétně udělat ještě tento měsíc?`,

    predict: `${ctx}

Předpověz moje výdaje na příští měsíc (${CZ_M[(S.curMonth+1)%12]}) a odpověz:
1. Odhadované výdaje – celkem v Kč
2. Kde hrozí překročení
3. Sezónní vlivy (svátky, prázdniny, atd.)
4. **Varování**: Hrozí mi v příštích 2 měsících záporné saldo?
5. Co udělat preventivně`,

    debts: `${ctx}

Analyzuj moje dluhy a doporučení pro splácení (měsíce a úroky ber z bloku PŘEDPOČÍTÁNO APLIKACÍ, sám nepočítej):

**Metoda Snowball** (od nejmenší dluh):
- Pořadí splácení a proč
- Motivační efekt

**Metoda Avalanche** (od nejvyššího úroku):
- Pořadí splácení a proč
- Úspora na úrocích v Kč

**Moje doporučení**: Která metoda je pro mě lepší a proč?
Kolik přeplatím celkem? Doporučuješ konsolidaci?`,

    reserve: `${ctx}

Analyzuj moji finanční rezervu (čísla ber z bloku PŘEDPOČÍTÁNO APLIKACÍ, sám nepočítej):
1. **Aktuální rezerva** – kolik měsíců výdajů mám pokryto?
2. **Doporučená rezerva** – pro mé výdaje je ideálních X Kč (3-6 měsíců)
3. **Chybí mi** – X Kč pro dosažení bezpečné rezervy
4. **Plán**: Kolik odkládat měsíčně aby jsem rezervu doplnil/a za 6/12 měsíců?
5. Kam rezervu uložit (spořicí účet, termínovaný vklad)?`,

    simulate: `${ctx}

Proveď finanční simulaci spoření. Čísla ber z bloku PŘEDPOČÍTÁNO APLIKACÍ, sám nepočítej:
1. Odložím 500 Kč/měs → za 1/3/5/10 let mám? (při 3% a 5% úroku) – použij řádek „Spoření“ z PŘEDPOČÍTÁNO
2. Odložím 1 000 Kč/měs → za 1/3/5/10 let mám? (stejný řádek)
3. Odložím 2 000 Kč/měs → za 1/3/5/10 let mám? (stejný řádek)
4. Pro můj příjem – kolik % doporučuješ odkládat?
5. Kdy dosáhnu finanční nezávislosti (25× roční výdaje)?`,

    score: `${ctx}

Moje finanční skóre je ${score.total}/100 (${score.grade.label}).
Složky: ${score.components.map(c=>c.label+' '+(c.avail?c.score+'/'+c.max:'nezměřeno')).join(', ')}.

1. Co táhne skóre dolů nejvíce?
2. **Top 3 akce** pro zlepšení skóre – seřazené dle dopadu
3. Realisticky – na jaké skóre se mohu dostat za 3 měsíce?
4. Co udělat jako první tento týden?`,

    receipts: receipts.length > 0
      ? `${ctx}

Mám naskenováno ${receipts.length} účtenek.
Top obchody: ${Object.entries(receipts.reduce((a,r)=>{a[r.store||'?']=(a[r.store||'?']||0)+(r.total||0);return a},{})).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([s,v])=>s+': '+fmt(v)+' Kč').join(', ')}.

Analyzuj moje nákupní návyky:
1. Kde utrácím nejvíce a je to oprávněné?
2. **Zvýšené výdaje** – vidíš trend zdražování?
3. Kde konkrétně ušetřit (jiný obchod, jiné produkty)?
4. Jak se moje nákupní chování liší od průměru ČR?`
      : `${ctx}\n\nNemám naskenované účtenky. Poraď mi co funkce analýzy účtenek přinese a jak ji využít.`,

    retirement: `${ctx}

Poraď mi ohledně finančních cílů:
1. **Finanční rezerva** – mám dost? Kolik chybí?
2. **Důchod** – při mých příjmech a spoření – jak si stojím?
3. **Finanční nezávislost** – kdy ji dosáhnu při současném tempu?
4. **Investiční doporučení** – ETF, akcie, nebo spořicí účet?
5. **Konkrétní plán** – co udělat tento měsíc jako první krok`,
  };

  const labels = {
    analyze:'📊 Analýza výdajů', savings:'💰 Úspory & rezerva',
    budget:'⚠️ Varování & predikce', predict:'🔮 AI predikce',
    debts:'💳 Snowball vs Avalanche', reserve:'🛡 Finanční rezerva',
    simulate:'📈 Simulace spoření', score:'🏆 Zlepšit skóre',
    receipts:'📸 Z účtenek', retirement:'🎯 Cíle & důchod'
  };

  addAiMsg('user', labels[type]);
  if(curPage !== 'ai') showPageByName('ai');
  const log = document.getElementById('aiChatLog');
  const thinking = document.createElement('div');
  thinking.className = 'ai-msg ai-msg-thinking';
  thinking.textContent = '✦ Analyzuji tvá data...';
  log.appendChild(thinking); log.scrollTop = log.scrollHeight;
  const btn = document.getElementById('aiSendBtn'); if(btn) btn.disabled=true;
  const reply = await callClaude(prompts[type]);
  log.removeChild(thinking); if(btn) btn.disabled=false;
  if(reply) { _aiChatHistory.push({role:'user',content:labels[type]},{role:'assistant',content:reply}); addAiMsg('assistant',reply); }
}

// Proaktivní analýza po přihlášení
//  S28 (v12.37, audit bod 21, Milan: „nechci zbytečně plýtvat penězi a AI voláním“): tip se ptá AI nejvýš
//  JEDNOU DENNĚ a uloží se (uiCfg.aiTip – synchronizuje se, takže telefon a počítač se neptají každý zvlášť).
//  Dřív se AI volala při KAŽDÉM otevření AI rádce a výsledek se kvůli dvěma prvkům se stejným id zapsal
//  na Dashboard, takže na stránce AI rádce nebyl vidět. Text od AI se vkládá jako text, ne jako HTML (escHtml).
function _aiTipHTML(reply) {
  const low = String(reply || '').toLowerCase();
  const isWarning = ['pozor','překro','příliš','varov','riziko','nízk','chyb'].some(w => low.includes(w));
  const e = s => (typeof escHtml === 'function') ? escHtml(String(s)) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<div style="background:${isWarning?'var(--debt-bg)':'var(--income-bg)'};border:1px solid ${isWarning?'rgba(251,191,36,.3)':'rgba(74,222,128,.2)'};border-radius:12px;padding:12px 16px;display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:1.2rem;flex-shrink:0">${isWarning?'⚠️':'💡'}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:.72rem;font-weight:700;color:var(--text3);margin-bottom:2px">AI RÁDCE · DNEŠNÍ TIP</div>
          <div style="font-size:.82rem;color:var(--text2);overflow-wrap:anywhere">${e(reply)}</div>
        </div>
      </div>`;
}
//  v13.05 (Milan: „pokud se spouští sám, je to chybné“): rychlá kontrola se už NEspouští sama při otevření AI rádce
//  (stála 1 zprávu z měsíčního limitu chatu každý den). Bez dnešního tipu se ukáže jen tlačítko; AI se zeptá po klepnutí.
function _aiTipTlacitkoHTML() {
  return `<button class="btn btn-ghost btn-sm" onclick="aiProactiveCheck(true)" style="width:100%;justify-content:center;flex-wrap:wrap;gap:2px 6px;text-align:center">🤖 Vysvětli víc s AI <span style="color:#fbbf24;font-weight:400">· ⚡ spotřebuje 1 AI volání (zprávu z měsíčního limitu chatu)</span></button>`;
}
// ══════════════════════════════════════════════════════
//  v13.16 (TODO-425, Milan S30): 💡 RYCHLÁ KONTROLA ZDARMA – tipy z pravidel, bez AI.
//  Appka sama najde: ① překročený (nebo skoro vyčerpaný) limit kategorie, ② největší nárůst kategorie
//  proti průměru 3 předchozích měsíců s daty, ③ nejbližší splatnost do 7 dní. Žádné AI volání, žádný limit.
//  AI zůstává jen na tlačítko „🤖 Vysvětli víc“ a dostane tyhle nálezy jako podklad.
//  Čísla: getActual (stejně jako Kategorie a Predikce – bez přesunů, rozdělená platba jen v částech),
//  limit = catLimitVydaju (Kategorie → ✎ → Limit finančního zdraví, % ze základu příjmu nebo Kč).
// ══════════════════════════════════════════════════════
function rychlaKontrolaTipy(D, m, y, dnesD) {
  D = D || getData();
  m = Number.isInteger(m) ? m : S.curMonth; y = Number.isInteger(y) ? y : S.curYear;
  const dnes = dnesD instanceof Date ? dnesD : new Date();
  const probiha = dnes.getMonth() === m && dnes.getFullYear() === y;
  const dniVMesici = new Date(y, m + 1, 0).getDate(), zbyvaDni = probiha ? dniVMesici - dnes.getDate() : 0;
  const kc = v => (typeof fmt === 'function' ? fmt(Math.round(v)) : String(Math.round(v))) + ' Kč';
  const cats = (D.categories || []).filter(c => c && (c.type === 'expense' || c.type === 'both') && !c.archived);
  const utr = c => (typeof getActual === 'function' ? getActual(c.id, null, m, y, D) : 0) || 0;
  const tipy = [];
  //  ① limity kategorií
  const base = typeof computeBaseIncome === 'function' ? computeBaseIncome(D, m, y) : 0;
  const lim = cats.map(c => ({ c, limit: typeof catLimitVydaju === 'function' ? catLimitVydaju(c, base) : 0 })).filter(x => x.limit > 0)
    .map(x => Object.assign(x, { u: utr(x.c) }));
  const pres = lim.filter(x => x.u > x.limit).sort((a, b) => (b.u - b.limit) - (a.u - a.limit));
  if (pres.length) {
    const x = pres[0];
    tipy.push({ druh: 'limit', uroven: 'varovani', ikona: '🎯', text: `${x.c.icon || ''} ${x.c.name}: utraceno ${kc(x.u)}, limit ${kc(x.limit)} – o ${kc(x.u - x.limit)} víc.`
      + (pres.length > 1 ? ` Přes limit je i ${pres.slice(1, 4).map(z => z.c.name).join(', ')}${pres.length > 4 ? '…' : ''}.` : ''), stranka: 'kategorie' });
  } else if (probiha) {
    const skoro = lim.filter(x => x.u >= x.limit * 0.9).sort((a, b) => b.u / b.limit - a.u / a.limit)[0];
    if (skoro) tipy.push({ druh: 'limit', uroven: 'pozor', ikona: '🎯', text: `${skoro.c.icon || ''} ${skoro.c.name}: vyčerpáno ${Math.round(skoro.u / skoro.limit * 100)} % limitu (${kc(skoro.u)} z ${kc(skoro.limit)}), do konce měsíce zbývá ${zbyvaDni} ${zbyvaDni === 1 ? 'den' : zbyvaDni < 5 ? 'dny' : 'dní'}.`, stranka: 'kategorie' });
  }
  //  ② nárůst proti průměru 3 předchozích měsíců, které mají nějaké transakce
  const pred = [];
  for (let i = 1; i <= 12 && pred.length < 3; i++) {
    let mm = m - i, yy = y; while (mm < 0) { mm += 12; yy--; }
    if ((getTx(mm, yy, D) || []).length) pred.push([mm, yy]);
  }
  if (pred.length) {
    const kandidati = cats.map(c => {
      const prum = pred.reduce((a, [mm, yy]) => a + ((typeof getActual === 'function' ? getActual(c.id, null, mm, yy, D) : 0) || 0), 0) / pred.length;
      const ted = utr(c), rozdil = ted - prum;
      return { c, prum, ted, rozdil, pct: prum > 0 ? rozdil / prum * 100 : 0 };
    }).filter(x => x.prum >= 200 && x.rozdil >= Math.max(500, x.prum * 0.25));   // probíhající měsíc: už teď nad průměrem celého měsíce
    kandidati.sort((a, b) => b.rozdil - a.rozdil);
    const x = kandidati[0];
    if (x) tipy.push({ druh: 'narust', uroven: 'pozor', ikona: '📈', text: `${x.c.icon || ''} ${x.c.name}: ${kc(x.ted)} – o ${kc(x.rozdil)} (${Math.round(x.pct)} %) víc než průměr ${pred.length === 1 ? 'předchozího měsíce' : pred.length + ' předchozích měsíců'} (${kc(x.prum)})${probiha ? ', a měsíc ještě neskončil' : ''}.`, stranka: 'statistiky' });
  }
  //  ③ nejbližší splatnost (vždy od dneška, nezávisle na zobrazeném měsíci)
  const spl = typeof getUpcomingNotifications === 'function' ? (getUpcomingNotifications(7) || []) : [];
  if (spl.length) {
    const p = spl[0], kdy = p.daysTo === 0 ? 'dnes' : p.daysTo === 1 ? 'zítra' : `za ${p.daysTo} ${p.daysTo < 5 ? 'dny' : 'dní'}`;
    const d = new Date(p.date), dat = isNaN(d) ? '' : ` (${d.getDate()}. ${d.getMonth() + 1}.)`;
    const vse = spl.reduce((a, i) => a + (i.amount || 0), 0);
    tipy.push({ druh: 'splatnost', uroven: p.daysTo <= 1 ? 'varovani' : 'info', ikona: '📅', text: `${kdy[0].toUpperCase() + kdy.slice(1)}${dat} splatnost: ${p.name || 'platba'} ${kc(p.amount || 0)}.`
      + (spl.length > 1 ? ` Do 7 dní celkem ${spl.length} platby za ${kc(vse)}.` : ''), stranka: 'budouci' });
  }
  return { tipy, probiha, mesicu: pred.length };
}
function rychlaKontrolaHTML(D, m, y) {
  const e = s => (typeof escHtml === 'function') ? escHtml(String(s)) : String(s);
  let r;
  try { r = rychlaKontrolaTipy(D, m, y); } catch (err) { console.warn('rychlaKontrola', err); return ''; }
  const barva = { varovani: 'var(--expense)', pozor: '#fbbf24', info: 'var(--bank)' };
  const radky = r.tipy.length
    ? r.tipy.map(t => `<div onclick="showPage('${t.stranka}')" style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--border);cursor:pointer">
        <span style="font-size:1rem;flex-shrink:0">${t.ikona}</span>
        <span style="font-size:.8rem;color:var(--text2);line-height:1.45;flex:1;min-width:0;overflow-wrap:anywhere;border-left:3px solid ${barva[t.uroven] || 'var(--border)'};padding-left:8px">${e(t.text.replace(/\s+/g, ' ').trim())}</span>
        <span style="color:var(--text3);font-size:.8rem">›</span></div>`).join('')
    : `<div style="font-size:.8rem;color:var(--income);padding:7px 0;border-top:1px solid var(--border)">✅ ${r.mesicu ? 'Žádný překročený limit, nečekaný nárůst ani splatnost do 7 dní.' : 'Žádný překročený limit ani splatnost do 7 dní. Srovnání s průměrem začne, až budeš mít data aspoň za jeden předchozí měsíc.'}</div>`;
  return `<div class="card" style="margin-bottom:10px"><div class="card-body" style="padding:12px 14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
      <span style="font-weight:700;font-size:.86rem">💡 Rychlá kontrola</span>
      <span style="font-size:.66rem;color:var(--income);background:var(--income-bg);border-radius:8px;padding:2px 7px">zdarma · bez AI</span>
    </div>
    <div style="font-size:.68rem;color:#a8aec8;margin-bottom:2px">${e((typeof CZ_M !== 'undefined' ? CZ_M[Number.isInteger(m) ? m : S.curMonth] + ' ' : '') + (Number.isInteger(y) ? y : S.curYear))}${r.probiha ? ' · měsíc probíhá' : ''} · klepnutím otevřeš stránku</div>
    ${radky}
  </div></div>`;
}
//  nálezy jako text pro AI (aby AI vysvětlovala, ne počítala)
function rychlaKontrolaProAI(D) {
  try { const r = rychlaKontrolaTipy(D, S.curMonth, S.curYear); return r.tipy.length ? 'Aplikace už spočítala (čísla jsou správně, nepřepočítávej je):\n- ' + r.tipy.map(t => t.text.replace(/\s+/g, ' ').trim()).join('\n- ') : 'Aplikace nenašla překročený limit, nečekaný nárůst ani splatnost do 7 dní.'; }
  catch (e) { return ''; }
}
async function aiProactiveCheck(vynutit) {
  const alertEl = document.getElementById('aiProactiveAlert');
  if(!alertEl) return;
  const dnes = (typeof ffDnes === 'function') ? ffDnes() : new Date().toISOString().slice(0, 10);
  const ulozeny = S.uiCfg && S.uiCfg.aiTip;
  const zdarma = typeof rychlaKontrolaHTML === 'function' ? rychlaKontrolaHTML(getData(), S.curMonth, S.curYear) : '';   // v13.16 (TODO-425)
  if(ulozeny && ulozeny.den === dnes && ulozeny.text) { alertEl.innerHTML = zdarma + _aiTipHTML(ulozeny.text); return; }   // dnes už se AI ptala
  if(typeof viewingUid !== 'undefined' && viewingUid) { alertEl.innerHTML = zdarma; return; }   // prohlížení partnera – AI se neptá a nic neukládá
  if(vynutit !== true) { alertEl.innerHTML = zdarma + _aiTipTlacitkoHTML(); return; }
  alertEl.innerHTML = zdarma + '<div style="font-size:.8rem;color:#a8aec8;padding:6px 0">⏳ AI kontroluje tvoje finance…</div>';
  if(window._aiTipBezi) return; window._aiTipBezi = true;
  try { await _aiProactiveZeptej(alertEl, dnes); } finally { window._aiTipBezi = false; }
}
async function _aiProactiveZeptej(alertEl, dnes) {
  const token = await getAuthToken();
  if(!token) return;
  const D = getData();
  const txs = getTx(S.curMonth, S.curYear, D);
  const _zdarma = () => typeof rychlaKontrolaHTML === 'function' ? rychlaKontrolaHTML(D, S.curMonth, S.curYear) : '';   // v13.16
  if(txs.length < 3) { if(alertEl) alertEl.innerHTML = _zdarma() + '<div style="font-size:.8rem;color:#a8aec8;padding:6px 0">Na kontrolu s AI jsou potřeba aspoň 3 transakce v měsíci.</div>'; return; } // nedostatek dat

  const ctx = buildFinanceContext();
  const score = computeFinancialScore(D);

  try {
    const reply = await callClaude(
      `${ctx}\n\n${typeof rychlaKontrolaProAI === 'function' ? rychlaKontrolaProAI(D) + '\n\n' : ''}Provéď rychlou kontrolu (max 2 věty). Identifikuj JEDINÝ nejdůležitější poznatek nebo varování. Začni přímo poznatkem bez úvodu. Formát: jedna věta co je problém/pozitivum, druhá věta co udělat.`,
      'Odpověz maximálně 2 větami. Buď velmi konkrétní s čísly.'
    );
    if(reply && alertEl) {
      S.uiCfg = S.uiCfg || {}; S.uiCfg.aiTip = { den: dnes, text: String(reply).slice(0, 600) };
      if(typeof save === 'function') save();
      alertEl.innerHTML = _zdarma() + _aiTipHTML(reply);
    } else if(alertEl) alertEl.innerHTML = _zdarma() + _aiTipTlacitkoHTML();
  } catch(e) { console.log('Proactive check failed:', e); if(alertEl) alertEl.innerHTML = _zdarma() + _aiTipTlacitkoHTML(); }
}
async function aiCategorizeTx(){
  const name=document.getElementById('aiCatInput').value.trim();if(!name){alert('Zadej název transakce');return;}
  const el=document.getElementById('aiCatResult');if(!el)return;

  // TODO-014: Nejdřív zkontroluj lokální mapování
  await loadCategoryMappings();
  const cached = lookupCategoryMapping(name);
  if(cached){
    const cat=S.categories.find(c=>c.id===cached.catId);
    if(cat){
      el.innerHTML=`<div style="background:var(--surface2);border-radius:10px;padding:12px;border:1px solid var(--income)33">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <span style="font-size:1.1rem">${cat.icon}</span><strong>${cat.name}</strong>
          ${cached.subcat?`<span style="color:var(--text3);font-size:.78rem">→ ${cached.subcat}</span>`:''}
          <span style="margin-left:auto;font-size:.72rem;color:var(--income)">🧠 Z paměti (${cached.count}×)</span>
        </div>
        <div style="font-size:.76rem;color:var(--text3)">Dříve přiřazeno do této kategorie</div>
        <div style="display:flex;gap:6px;margin-top:8px">
          <button class="btn btn-accent btn-sm" onclick="applyAiCat('${cached.catId}','${(cached.subcat||'').replace(/'/g,"\\'")}','${name.replace(/'/g,"\\'")}')">✓ Použít</button>
          <button class="btn btn-ghost btn-sm" onclick="document.getElementById('aiCatResult').innerHTML='';aiCategorizeTxForce()">🔄 Dotázat AI</button>
        </div>
      </div>`;
      return;
    }
  }

  await aiCategorizeTxForce(name);
}

async function aiCategorizeTxForce(nameOverride){
  const name=nameOverride||document.getElementById('aiCatInput')?.value?.trim();if(!name)return;
  const catNames=S.categories.map(c=>`${c.id}:${c.icon}${c.name}(${c.type})`).join(', ');
  const el=document.getElementById('aiCatResult');if(!el)return;
  el.innerHTML='<div style="color:var(--text3);font-size:.8rem;padding:8px">⏳ Dotazuji AI…</div>';
  const res=await callClaude(`Mám tyto kategorie: ${catNames}\n\nZařaď transakci "${name}" do nejlepší kategorie. Odpověz POUZE JSON: {"catId":"...", "catName":"...", "subcat":"...", "coicop": <číslo oddílu COICOP 2024 (1-13), kam výdaj patří>, "confidence":"high/mid/low", "reason":"..."}`, 'Odpovídej pouze validním JSON bez markdown bloků.');
  if(!res){el.innerHTML='';return;}
  try{
    const raw=JSON.parse(res.replace(/```json|```/g,'').trim());
    const j = typeof validateAiCatJSON === 'function' ? validateAiCatJSON(raw) : raw; // TODO-008
    const cat=S.categories.find(c=>c.id===j.catId);
    const confColor=j.confidence==='high'?'var(--income)':j.confidence==='mid'?'var(--debt)':'var(--text3)';
    el.innerHTML=`<div style="background:var(--surface2);border-radius:10px;padding:12px;border:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <span style="font-size:1.1rem">${cat?.icon||'📋'}</span><strong>${j.catName}</strong>
        ${j.subcat?`<span style="color:var(--text3);font-size:.78rem">→ ${j.subcat}</span>`:''}
        <span style="margin-left:auto;font-size:.72rem;color:${confColor}">${j.confidence==='high'?'✓ Jistý':j.confidence==='mid'?'~ Pravděpodobný':'? Nejistý'}</span>
      </div>
      <div style="font-size:.76rem;color:var(--text3);margin-bottom:10px">${j.reason}</div>
      ${j.coicop?`<div style="display:flex;align-items:center;gap:7px;font-size:.74rem;color:#a8aec8;margin-bottom:10px">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:${(typeof COICOP_GROUPS_DEF!=='undefined'&&COICOP_GROUPS_DEF.find(g=>g.id===j.coicop))?.color||'#aaa'};color:#000;font-size:.66rem;font-weight:800;flex-shrink:0">${j.coicop}</span>
        🧭 COICOP ${j.coicop} – ${(typeof COICOP_GROUPS_DEF!=='undefined'&&COICOP_GROUPS_DEF.find(g=>g.id===j.coicop))?.name||''}
      </div>`:''}
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-accent btn-sm" onclick="applyAiCatMemory('${j.catId}','${(j.subcat||'').replace(/'/g,"\\'")}','${name.replace(/'/g,"\\'")}')">🧠 Zapamatovat</button>
        ${j.coicop&&cat&&!cat.coicop?`<button class="btn btn-ghost btn-sm" onclick="applyAiCoicop('${j.catId}',${j.coicop})">🧭 Přiřadit COICOP ${j.coicop} kategorii</button>`:''}
        <button class="btn btn-ghost btn-sm" onclick="applyAiCatAndAdd('${j.catId}','${(j.subcat||'').replace(/'/g,"\\'")}','${name.replace(/'/g,"\\'")}')">➕ Zapamatovat & přidat transakci</button>
      </div>
    </div>`;
  }catch(e){el.innerHTML=`<div style="color:var(--text3);font-size:.8rem">Nepodařilo se zpracovat odpověď. Zkus znovu.</div>`;}
}

// S12.1: AI navrhlo COICOP – ulož ho kategorii do Firebase (vlastní kategorie bez čísla)
function applyAiCoicop(catId, num){
  if(viewingUid) return;
  num = parseInt(num); if(!(num>=1&&num<=13)) return;
  const c = S.categories.find(x=>x.id===catId); if(!c) return;
  c.coicop = num; save();
  if(typeof showToast==='function') showToast(`🧭 Kategorie ${c.name} → COICOP ${num}`);
  else alert(`🧭 Kategorie ${c.name} → COICOP ${num}`);
}

// Jen uloží mapování – NEotevírá modal
function applyAiCatMemory(catId, subcat, txName){
  if(txName) saveCategoryMapping(txName, catId, subcat||'');
  const el=document.getElementById('aiCatResult');
  if(el){
    const cat=S.categories.find(c=>c.id===catId);
    el.innerHTML+=`<div style="margin-top:8px;font-size:.76rem;color:var(--income)">✅ Zapamatováno → ${cat?.name||catId}</div>`;
  }
}

// Uloží mapování A otevře modal přidat transakci
function applyAiCatAndAdd(catId, subcat, txName){
  if(txName) saveCategoryMapping(txName, catId, subcat||'');
  selCatId=catId; selSub=subcat||'';
  openAddTx();
  setTimeout(()=>{ renderCatPicker(); },100);
}

// Legacy alias (pro případ volání z cache UI)
function applyAiCat(catId, subcat, txName){
  applyAiCatAndAdd(catId, subcat, txName);
}

// ══════════════════════════════════════════════════════

if (typeof window !== 'undefined') Object.assign(window, { rychlaKontrolaTipy, rychlaKontrolaHTML, rychlaKontrolaProAI });
