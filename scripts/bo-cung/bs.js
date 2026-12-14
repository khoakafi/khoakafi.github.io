const {T,N,iso,vni,BO,KHONG,val20,D}=require('./lib.js');const {feat,sap}=require('./ft.js');const fs=require('fs');
const w={};new Function('window',fs.readFileSync(__dirname+'/../../signals_data.js','utf8'))(w);
const ngay=new Map(D.d.map((d,i)=>[d,i]));
const deals=[];
for(const t of Object.keys(w.SIGS.t)){const m=w.SIGS.t[t].m||[];for(let k=0;k<m.length;k++){if(m[k][1]!=='X')continue;const i=ngay.get(Math.round(m[k][0]/86400));if(i==null||!T[t])continue;
  let ret=null,sd=null;for(let q=k+1;q<m.length;q++){if(m[q][1]==='S'){ret=parseFloat(String(m[q][2]).replace('%','').replace('+',''));sd=m[q][0];break}if(m[q][1]==='X')break}
  const f=feat(t,i-1);deals.push({t,i,d:iso(i),ret,mo:ret==null,bo:BO.includes(t),f,m60:sap(t,i)});}}
deals.sort((a,b)=>a.i-b.i);
const co=deals.filter(d=>d.f);console.log('deal B* (dau X):',deals.length,'| co du so:',co.length,'| chua dong:',deals.filter(d=>d.mo).length,'| ma bo cung:',deals.filter(d=>d.bo).length);
const tk=(ten,a)=>{const r=a.filter(d=>d.ret!=null);const tb=r.reduce((s,d)=>s+d.ret,0)/(r.length||1);const th=r.filter(d=>d.ret>0).length;const xau=a.filter(d=>d.m60<=-0.25).length;
  console.log(ten.padEnd(34),'n='+a.length,'| TB '+tb.toFixed(1)+'%/deal','| thang '+th+'/'+r.length,'| lo nang nhat '+(r.length?Math.min(...r.map(d=>d.ret)).toFixed(0):'-')+'%','| 60 phien sau co luc kem VNI >=25%: '+xau)};
tk('Tat ca',co);
for(const ng of [0.15,0.25,0.35,0.45]){tk('corr120 < '+ng,co.filter(d=>d.f.corr<ng));tk('corr120 >= '+ng,co.filter(d=>d.f.corr>=ng));}
tk('run250 >= 80%',co.filter(d=>d.f.run250>=0.8));tk('run250 < 80%',co.filter(d=>d.f.run250<0.8));
tk('corr<0.25 & run250>=80%',co.filter(d=>d.f.corr<0.25&&d.f.run250>=0.8));
tk('corr<0.35 & run250>=80%',co.filter(d=>d.f.corr<0.35&&d.f.run250>=0.8));
console.log('\n-- deal co corr120 < 0.35 (xep theo corr):');
co.filter(d=>d.f.corr<0.35).sort((a,b)=>a.f.corr-b.f.corr).forEach(d=>console.log(d.d,d.t.padEnd(4),'corr',d.f.corr.toFixed(2),'run250',(d.f.run250*100).toFixed(0)+'%','GTGD',d.f.val.toFixed(0),'| deal',d.ret==null?'dang mo':d.ret+'%','| 60p kem VNI nhat',(d.m60*100).toFixed(0)+'%',d.bo?'[BO CUNG]':''));
console.log('\n-- 12 deal lo nang nhat:');co.filter(d=>d.ret!=null).sort((a,b)=>a.ret-b.ret).slice(0,12).forEach(d=>console.log(d.d,d.t,'deal',d.ret+'%','corr',d.f.corr.toFixed(2),'run250',(d.f.run250*100).toFixed(0)+'%',d.bo?'[BO CUNG]':''));
fs.writeFileSync(__dirname+'/deals.json',JSON.stringify(deals));
