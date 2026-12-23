// Top 5 sau phien: loc theo tieu chi da kiem dinh cua he thong. Doc gia.json.gz (gia den hom nay) + dashboard_data.js + hoso + khoi ngoai.
const z=require('zlib'),fs=require('fs');const WT=__dirname+'/../../';
const D=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/gia.json.gz')));const N=D.d.length,iso=i=>new Date(D.d[i]*864e5).toISOString().slice(0,10);
const w={};for(const f of ['dashboard_data.js','khoingoai_data.js','signals_data.js'])new Function('window',fs.readFileSync(WT+f,'utf8'))(w);
const app=fs.readFileSync(WT+'dashboard_app.js','utf8');const SEC=JSON.parse(app.match(/const SEC_MAP=(\{.*?\});/s)[1]);
const LOAI=new Set(['DCL','VC3','SSB','KHG','VPI','CTF','KOS','TAL','KSF','VTZ','MZG','HHP','MST','CDC','VVS','TDP','NAF','TIG','VFS','KLB','HNG','F88']);
const ix=JSON.parse(fs.readFileSync(WT+'hoso/index.json'));
const vni=D.vni;let pk=N-1;for(let i=N-260;i<N;i++)if(vni[i]>vni[pk])pk=i;
const X={};for(const t of Object.keys(D.t)){const x=D.t[t];const c=new Float64Array(N),h=new Float64Array(N),l=new Float64Array(N),v=new Float64Array(N);let last=0;
  for(let i=0;i<N;i++){const k=i-x.s;const cc=k>=0&&k<x.c.length?x.c[k]:0;if(cc>0){last=cc;h[i]=x.h[k];l[i]=x.l[k];v[i]=x.v[k]}else{h[i]=last;l[i]=last}c[i]=last}X[t]={c,h,l,v,s:x.s}}
const L=N-1;
function leader(t){const x=X[t];let s=0;for(const n of [20,50,100,200]){let hi=0,lo=1e9,pos=0,neg=0;for(let i=L-n+1;i<=L;i++){if(x.h[i]>hi)hi=x.h[i];if(x.l[i]>0&&x.l[i]<lo)lo=x.l[i];
    const tp=(x.h[i]+x.l[i]+x.c[i])/3,tp0=(x.h[i-1]+x.l[i-1]+x.c[i-1])/3;if(tp>tp0)pos+=tp*x.v[i];else if(tp<tp0)neg+=tp*x.v[i]}
  s+=(hi>lo?(x.c[L]-lo)/(hi-lo)*100:50)+(pos+neg>0?pos/(pos+neg)*100:50)}return s}
const rows=[];
for(const r of w.SUMMARY.rows){const t=r.t,x=X[t];if(!x||x.s>L-260)continue;const p=x.c[L];if(!(p>0))continue;
  let val=0;for(let i=L-19;i<=L;i++)val+=x.v[i]*x.c[i];val=val/20/1e6;
  const q=r.q||[];let ttm=null,ttm0=null,qy=null;if(q.length>=8){const a=q.slice(-4),b=q.slice(-8,-4);ttm=a.reduce((s,k)=>s+k[3],0);ttm0=b.reduce((s,k)=>s+k[3],0);const q1=q[q.length-1],q0=q.find(k=>k[0]===q1[0]-1&&k[1]===q1[1]);if(q0)qy=q0[3]>0?(q1[3]/q0[3]-1)*100:(q1[3]>0?999:-999)}
  const g=ttm!=null&&ttm0>0?(ttm/ttm0-1)*100:null;const pe=r.pe>0&&r.p>0?r.pe*p/r.p:null,pb=r.pb>0&&r.p>0?r.pb*p/r.p:null;
  let hi250=0;for(let i=L-249;i<=L;i++)if(x.c[i]>hi250)hi250=x.c[i];let ma50=0,ma200=0;for(let i=L-49;i<=L;i++)ma50+=x.c[i]/50;for(let i=L-199;i<=L;i++)ma200+=x.c[i]/200;
  const tuDinh=(p/x.c[pk]-1)*100,vniTuDinh=(vni[L]/vni[pk]-1)*100,r60=(p/x.c[L-60]-1)*100-(vni[L]/vni[L-60]-1)*100;
  let hs=null;if(ix[t]){try{const h=JSON.parse(fs.readFileSync(WT+'hoso/'+t+'.json'));const cs=(h.kich_ban||[]).find(k=>/Cơ sở/i.test(k.ten)),xau=(h.kich_ban||[]).find(k=>/Xấu/i.test(k.ten));let hsCh=1;(h.chia||[]).forEach(c=>{if(c[0]>h.cap_nhat)hsCh*=c[1]});
    if(cs)hs={cs:cs.gia/hsCh,xau:xau?xau.gia/hsCh:null,ngay:h.cap_nhat,td:(h.tieu_de&&(h.tieu_de.t||h.tieu_de))||''}}catch(e){}}
  const kn=w.KNG.s[t];const kn20=kn&&kn.n?kn.n.slice(-20).reduce((s,k)=>s+(k||0),0):null;
  rows.push({t,sec:SEC[t]||(kn&&kn.sec)||'',san:r.b,p,chg:(p/x.c[L-1]-1)*100,val,pe,pb,roe:r.roe,g,qy,peg:pe!=null&&g>0?pe/g:null,dHi:(p/hi250-1)*100,tuDinh,rel:tuDinh-vniTuDinh,r60,ma50:(p/ma50-1)*100,ma200:(p/ma200-1)*100,ld:leader(t),hs,up:hs?(hs.cs/p-1)*100:null,kn20,cap:r.cap*p/r.p,dy:r.dy,r12:(p/x.c[L-250]-1)*100,loai:LOAI.has(t),watch:r.watch&&r.wstar===1&&r.wgrade!=='weak'});}
module.exports={rows,iso,N,L,vni,pk,X,D};
if(require.main===module){
  console.log('phien cuoi:',iso(L),'| VN-Index',vni[L],'hom nay',((vni[L]/vni[L-1]-1)*100).toFixed(2)+'%','| dinh 1 nam',iso(pk),vni[pk],'->',((vni[L]/vni[pk]-1)*100).toFixed(1)+'%','| 20 phien',((vni[L]/vni[L-20]-1)*100).toFixed(1)+'%');
  const lq=rows.filter(r=>r.val>=30&&!r.loai);console.log('ma:',rows.length,'| GTGD>=30 ty:',lq.length);
  const pc=(a,f)=>(a.filter(f).length/a.length*100).toFixed(0)+'%';console.log('do rong (GTGD>=30 ty): tren MA50',pc(lq,r=>r.ma50>0),'| tren MA200',pc(lq,r=>r.ma200>0),'| cach dinh 1 nam >30%:',pc(lq,r=>r.dHi<-30),'| hom nay tang:',pc(lq,r=>r.chg>0));
  // dong tien: GTGD toan bo TB20 / TB250
  const tv=i=>{let s=0;for(const t in X){s+=X[t].v[i]*X[t].c[i]}return s/1e6};let a20=0,a250=0;for(let i=L-19;i<=L;i++)a20+=tv(i)/20;for(let i=L-249;i<=L;i++)a250+=tv(i)/250;console.log('GTGD khop (711 ma) hom nay',tv(L).toFixed(0),'ty | TB20',a20.toFixed(0),'| TB250',a250.toFixed(0),'| TB20/TB250',(a20/a250).toFixed(2));
  fs.writeFileSync(__dirname+'/rows.json',JSON.stringify(rows));
}
