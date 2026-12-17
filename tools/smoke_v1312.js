// FinanceFlow · smoke test · v13.12 (S31) · angličtina – další část slovníku + texty s číslem
//  Milan: „udělej další část překladu, překlad není kompletní ani v základním menu a kartách“
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const src=fs.readFileSync(najdi('i18n.js','../js/i18n.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const c={console,_settings:{lang:'en'}}; vm.createContext(c);
vm.runInContext(src+';this.P=i18nPreloz;this.D=I18N_EN;',c);
console.log('── slovník ──');
const tele=src.slice(src.indexOf('const I18N_EN = {'),src.indexOf('\n};',src.indexOf('const I18N_EN = {')));
const klice=[...tele.matchAll(/^\s*"((?:[^"\\]|\\.)*)":/gm)].map(m=>m[1]);
t('slovník bez zdvojených klíčů',klice.length===new Set(klice).size,klice.filter((k,i)=>klice.indexOf(k)!==i).slice(0,5));
t('slovník má přes 1 800 textů (dřív ~1 160)',Object.keys(c.D).length>1800,Object.keys(c.D).length);
t('žádný překlad není prázdný ani stejný jako čeština s diakritikou',Object.entries(c.D).every(([k,v])=>v&&!(v===k&&/[ěščřžýáíéúůťďň]/i.test(k))));
console.log('── Dashboard, Transakce, Nastavení, Sdílení ──');
const P=c.P;
t('📊 Přehled měsíce',P('📊 Přehled měsíce')==='📊 Month overview');
t('Nadcházející platby',P('Nadcházející platby')==='Upcoming payments');
t('hledání v Transakcích (placeholder)',P('Hledat název, poznámku, #tag, kategorii, částku nebo datum')==='Search name, note, #tag, category, amount or date');
t('Kategorie: 🔄 Pravidelný (emoji zůstane)',P('🔄 Pravidelný')==='🔄 Regular');
t('Sdílení: Jak sdílení funguje',P('Jak sdílení funguje')==='How sharing works');
t('výchozí podkategorie (Nájem, Lékař, Kavárna)',P('Nájem')==='Rent'&&P('Lékař')==='Doctor'&&P('Kavárna')==='Café');
t('Můj účet: Smazat účet',P('Smazat účet')==='Delete account');
console.log('── text s číslem ──');
t('číslo na konci: „Celkové saldo: 12 340 Kč“',P('Celkové saldo: 12 340 Kč')==='Total balance: 12 340 Kč',P('Celkové saldo: 12 340 Kč'));
t('číslo na začátku: „5 transakcí“',P('5 transakcí')==='5 transactions',P('5 transakcí'));
t('neznámá slovní část zůstane česky (žádné polovičaté překlady)',P('Zbývá 3 dny')===null&&P('Něco neznámého 12')===null);
t('měsíc + rok dál funguje',P('Prosinec 2026')==='December 2026');
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
