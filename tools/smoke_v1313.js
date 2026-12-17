// FinanceFlow · smoke test · v13.13 (S31) · ⛽ Tankování – počátek vozidla (TODO-417) a Čistý náklad Kč/km (TODO-390)
//  Milan: „U nového nebo nově koupeného vozidla počáteční stav km bez ceny za tankování, prostě počátek.
//  U staršího auta první tankování jako počátek sledování bez ceny za km, ale se zápočtem do Zaplaceno celkem.
//  Od druhého tankování se začíná počítat spotřeba na km.“
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const src=fs.readFileSync(najdi('vozidla.js','../js/vozidla.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const c={console,window:{},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem(){}},Math,JSON,Object,String,Number,Date,isFinite,parseFloat};
vm.createContext(c); vm.runInContext(src,c);
const blizko=(a,b)=>a!=null&&Math.abs(a-b)<0.005;
//  starší auto: 3 tankování, první se stavem tachometru
const z=[
  {datum:'2026-10-01',zaplaceno:1000,litry:25,tachometr:63500,plna:true},
  {datum:'2026-10-15',zaplaceno:1200,litry:30,tachometr:64000,plna:true},
  {datum:'2026-11-01',zaplaceno:1100,litry:28,tachometr:64500,plna:true},
];
console.log('── starší auto bez počátku ──');
let st=c.tankStatistiky(z);
t('Zaplaceno celkem včetně prvního tankování (3 300 Kč)',st.kcCelkem===3300);
t('Najeto od 1. tankování (1 000 km)',st.km===1000&&!st.odKoupe&&st.startDatum==='2026-10-01');
t('Cena za km bez prvního tankování: (1200+1100)/1000 = 2,30',blizko(st.cenaZaKm,2.3),st.cenaZaKm);
t('Spotřeba od druhého tankování: (30+28)/1000×100 = 5,8',blizko(st.spotreba,5.8),st.spotreba);
let us=c.tankUseky(z);
t('první tankování je „počátek sledování“, další ne',us[0].zacatek===true&&!us[1].zacatek&&us[1].ujeto===500);
console.log('── vozidlo s počátkem (datum koupě + tachometr) ──');
const poc={datum:'2026-09-20',tachometr:63030};
st=c.tankStatistiky(z,poc);
t('Najeto od koupě: 64 500 − 63 030 = 1 470 km',st.km===1470&&st.odKoupe);
t('Cena za km ze všech tankování po koupi: 3 300 / 1 470',blizko(st.cenaZaKm,3300/1470),st.cenaZaKm);
t('Spotřeba ze všech tankování po koupi: 83 l / 1 470 km',blizko(st.spotreba,83/1470*100),st.spotreba);
t('počátek není tankování (počet 3, Zaplaceno 3 300, měsíce bez koupě)',st.pocet===3&&st.kcCelkem===3300&&!st.mesice.some(m=>m.mesic==='2026-09'));
us=c.tankUseky(z,poc);
t('úseky: řádek 🏁 koupě + první tankování ujeto 470 km',us[0].pocatek&&us[0].zacatek&&us[1].ujeto===470&&!us[1].zacatek);
const mes=c.tankMesice(us);
t('měsíce: koupě (září) se nepočítá jako tankování',!mes.some(m=>m.mesic==='2026-09'&&m.pocet>0)&&mes.find(m=>m.mesic==='2026-10').km===970,mes);
t('počátek ze stejného dne jako tankování je první',c.tankUseky([{datum:'2026-09-20',zaplaceno:500,litry:10,tachometr:63100}],poc)[0].pocatek===true);
t('vozPocatek: bez tachometru = žádný počátek',c.vozPocatek({pocatek:{datum:'2026-01-01',tachometr:''}})===null&&c.vozPocatek({pocatek:{tachometr:'63030'}}).tachometr===63030);
console.log('── Čistý náklad Kč/km (TODO-390) ──');
st=c.tankStatistiky(z);
const pr=[{datum:'2026-09-01',castka:400},{datum:'2026-10-20',castka:300}];
t('stejný základ jako Cena za km, jen příspěvky od počátku: (2300 − 300) / 1000 = 2,00',blizko(c.vozCistyKm(st,pr),2.0),c.vozCistyKm(st,pr));
t('bez km → nic',c.vozCistyKm(c.tankStatistiky(z.slice(0,1)),pr)===null);
t('detail ukazuje Čistý náklad z vozCistyKm',/cistyKm != null \? _vozDes\(cistyKm, 2\) \+ ' Kč\/km · jako Cena za km'/.test(src));
t('správa vozidel: ✎ Počátek a pole při přidání',/vozPocatekUprav\('/.test(src)&&/id="vozPocTachN"/.test(src)&&/id="vozPocDatumN"/.test(src));
console.log(`\n${ok} ✅ · ${bad} ❌`); process.exit(bad?1:0);
