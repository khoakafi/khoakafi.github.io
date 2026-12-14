const {T,N,iso,vni,BO,KHONG,val20,D}=require('./lib.js');const {feat,sap}=require('./ft.js');const z=require('zlib'),fs=require('fs');
const P=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/pe.json.gz')));const vt=new Map(D.d.map((d,i)=>[d,i]));
const PE={},CAP={};for(const t of Object.keys(P.t)){const a=new Float64Array(N).fill(NaN),c=new Float64Array(N).fill(NaN);for(const [d,pe,cap] of P.t[t]){const i=vt.get(d);if(i==null)continue;if(pe!=null)a[i]=pe;if(cap!=null)c[i]=cap}PE[t]=a;CAP[t]=c}
// P/E tai phien i: lay so gan nhat trong 5 phien; co von hoa ma khong co P/E -> lo (-1); khong co ca hai -> thieu (null)
const peAt=(t,i)=>{if(!PE[t])return null;for(let k=i;k>i-5&&k>=0;k--){if(PE[t][k]===PE[t][k])return PE[t][k]}for(let k=i;k>i-5&&k>=0;k--){if(CAP[t][k]===CAP[t][k])return -1}return null};
module.exports={peAt,CAP};
if(require.main===module){
  const rows=[];for(const t of Object.keys(T)){for(let i=260+(t.charCodeAt(0)%10);i<N-60;i+=10){const x=T[t];if(i-250<x.s)continue;if(val20(t,i)<5)continue;const f=feat(t,i);if(!f)continue;const pe=peAt(t,i);if(pe==null)continue;rows.push({t,i,y:+iso(i).slice(0,4),m:sap(t,i),pe,...f});}}
  console.log('mau co P/E:',rows.length,'| sap>=40%:',(rows.filter(r=>r.m<=-0.4).length/rows.length*100).toFixed(2)+'%','| lo (khong co P/E):',rows.filter(r=>r.pe<0).length);
  const gd=r=>r.y<=2021?'2019-21':r.y===2022?'2022':'2023-26';
  const dong=(ten,fn)=>{const o=['2019-21','2022','2023-26'].map(p=>{const a=rows.filter(r=>gd(r)===p&&fn(r));const b=rows.filter(r=>gd(r)===p&&!fn(r));const tl=x=>x.length?(x.filter(r=>r.m<=-0.4).length/x.length*100).toFixed(1):'-';return p+': n='+a.length+' sap '+tl(a)+'% (con lai '+tl(b)+'%)'});console.log(ten.padEnd(40),o.join(' | '))};
  dong('P/E lo hoac > 40',r=>r.pe<0||r.pe>40);
  for(const ru of [0.5,0.8,1.0])for(const pe of [30,40,60])dong('H6 run250>='+ru*100+'% & (lo|P/E>'+pe+')',r=>r.run250>=ru&&(r.pe<0||r.pe>pe));
  dong('run250>=80% & P/E 0-40 (co LN do)',r=>r.run250>=0.8&&r.pe>=0&&r.pe<=40);
  for(const c of [0.35,0.45])dong('H7 H6(80%,40) & corr<'+c,r=>r.run250>=0.8&&(r.pe<0||r.pe>40)&&r.corr<c);
  dong('corr<0.35 & run250>=80% & P/E 0-40',r=>r.run250>=0.8&&r.pe>=0&&r.pe<=40&&r.corr<0.35);
  // B* deals
  const deals=require('./deals.json').filter(d=>d.f);deals.forEach(d=>d.pe=peAt(d.t,d.i-1));
  const tk=(ten,a)=>{const r=a.filter(d=>d.ret!=null);const tb=r.reduce((s,d)=>s+d.ret,0)/(r.length||1);console.log(ten.padEnd(40),'n='+a.length,'| TB '+tb.toFixed(1)+'%/deal | thang '+r.filter(d=>d.ret>0).length+'/'+r.length+' | tong '+r.reduce((s,d)=>s+d.ret,0).toFixed(0)+'%')};
  console.log('\n== Diem mua B* lich su ('+deals.length+' deal, thieu P/E: '+deals.filter(d=>d.pe==null).length+')');
  tk('Tat ca',deals);tk('H6 run250>=80% & (lo|P/E>40)',deals.filter(d=>d.pe!=null&&d.f.run250>=0.8&&(d.pe<0||d.pe>40)));tk('H6 nguong 50%/30',deals.filter(d=>d.pe!=null&&d.f.run250>=0.5&&(d.pe<0||d.pe>30)));
  tk('lo hoac P/E>40 (khong can tang nong)',deals.filter(d=>d.pe!=null&&(d.pe<0||d.pe>40)));tk('P/E>60 hoac lo',deals.filter(d=>d.pe!=null&&(d.pe<0||d.pe>60)));
  console.log('-- deal co P/E lo hoac > 30:');deals.filter(d=>d.pe!=null&&(d.pe<0||d.pe>30)).sort((a,b)=>a.i-b.i).forEach(d=>console.log(d.d,d.t.padEnd(4),'P/E',d.pe<0?'lo':d.pe.toFixed(0),'run250',(d.f.run250*100).toFixed(0)+'%','corr',d.f.corr.toFixed(2),'| deal',d.ret+'%',d.bo?'[BO CUNG]':''));
  console.log('-- deal tang nong run250>=80%:');deals.filter(d=>d.f.run250>=0.8).sort((a,b)=>a.i-b.i).forEach(d=>console.log(d.d,d.t.padEnd(4),'P/E',d.pe==null?'?':d.pe<0?'lo':d.pe.toFixed(0),'run250',(d.f.run250*100).toFixed(0)+'%','corr',d.f.corr.toFixed(2),'| deal',d.ret+'%',d.bo?'[BO CUNG]':''));
}
