// FinanceFlow · smoke test · v13.18 (S31) · Transakce rychleji – podezřelé duplicity (položka účtenky) jen ±1 den
//  Dřív: každá účtenka × všechny transakce bez účtenky. Teď přihrádky podle dne; výsledek stejný –
//  ověřeno i v prohlížeči na 8 letech dat (1 984 párů shodně se v13.17).
const vm=require('vm'),fs=require('fs'),path=require('path');
const najdi=(...c)=>c.map(p=>path.join(__dirname,p)).find(p=>fs.existsSync(p));
const src=fs.readFileSync(najdi('duplicates.js','../js/duplicates.js'),'utf8');
let ok=0,bad=0;const t=(n,c,i)=>{if(c){ok++;console.log('  ✅',n)}else{bad++;console.log('  ❌',n,i===undefined?'':JSON.stringify(i).slice(0,300))}};
const S={uiCfg:{},receipts:[]};
const c={S,console,Date,Math,String,Object,Array,Number,Map,Set,JSON,isNaN,parseFloat,RegExp,window:{},document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]},
  fmt:v=>String(v),txCZK:t=>t.amount,getData:()=>S,localStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>1};
c.window=c; vm.createContext(c); vm.runInContext(src,c);
//  účtenka 4. 12.: chleba 45 + káva 34 + benzín 988,40 = 1 067,40 → ručně zapsané položky v různé dny
const rc={id:'R1',store:'MOL',date:'2026-12-04',items:[{name:'Benzin natural 95',lineTotal:988.40,itemCatId:'auto'},{name:'Kava',lineTotal:34},{name:'Chleba',lineTotal:45}]};
S.receipts=[rc];
const tx=[{id:1,type:'expense',date:'2026-12-04',amount:1067.40,catId:'auto',name:'MOL',receiptId:'R1'},
  {id:2,type:'expense',date:'2026-12-04',amount:988.40,catId:'auto',name:''},      // stejný den → pár
  {id:3,type:'expense',date:'2026-12-05',amount:988.40,catId:'auto',name:''},      // vedlejší den → pár
  {id:4,type:'expense',date:'2026-12-07',amount:988.40,catId:'auto',name:''},      // 3 dny → ne
  {id:5,type:'expense',date:'2026-12-03',amount:988.40,catId:'auto',name:''}];     // den předtím → pár
c.dupUctenkaPro=t=>t.receiptId?{r:rc}:null;
const p=c.dupParyPolozka(tx).map(x=>x.b.id);
t('položka účtenky: stejný a vedlejší den ano, o 3 dny ne, pořadí jako v datech',JSON.stringify(p)==='[2,3,5]',p);
t('kód: přihrádky podle dne, přesná podmínka ±1 den zůstala, neplatné datum jako dřív',/const kandidati = a => \{ const k = Math\.floor\(new Date\(a\.date\) \/ DEN\); if \(k !== k\) return bez;/.test(src)&&/kandidati\(a\)\.forEach\(b => \{\n      const dd = Math\.abs\(\(new Date\(a\.date\) - new Date\(b\.date\)\) \/ 86400000\); if \(dd > 1\) return;/.test(src));
t('páry: typ a části téže platby se kontrolují před „není duplikát“',/if \(A\.t\.type !== B\.t\.type\) continue;[^\n]*\n      if \(A\.t\.splitId && A\.t\.splitId === B\.t\.splitId\) continue;[^\n]*\n      if \(dupJeNeni\(A\.t\.id, B\.t\.id\)\) continue;/.test(src));
//  rychlost: 400 účtenek × 4 000 transakcí
const R2=[],T2=[];for(let i=0;i<4000;i++){const d=new Date(2019,0,1+Math.floor(i/1.4));const ds=d.toISOString().slice(0,10);T2.push({id:'t'+i,type:'expense',date:ds,amount:50+(i%97),catId:'c'+(i%9),name:'X'+(i%31)});if(i%10===0){R2.push({id:'r'+i,store:'S',date:ds,items:[{name:'a',lineTotal:10},{name:'b',lineTotal:40+(i%97)}]});T2[i].receiptId='r'+i;}}
S.receipts=R2; c.dupUctenkaPro=t=>t.receiptId?{r:R2.find(r=>r.id===t.receiptId)}:null;
const a=Date.now(); c.dupParyPolozka(T2); const ms=Date.now()-a;
console.log('     400 účtenek × 4 000 transakcí: '+ms+' ms');
t('rychlé (pod 1,5 s i se zpomaleným hledáním účtenky)',ms<1500,ms);
console.log(`\nVýsledek: ${ok} ✅ · ${bad} ❌`); if(bad) process.exit(1);
