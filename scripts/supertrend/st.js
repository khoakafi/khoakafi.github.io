const z=require('zlib'),fs=require('fs');const WT=__dirname+'/../../';
const D=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/gia.json.gz')));const N=D.d.length,iso=i=>new Date(D.d[i]*864e5).toISOString().slice(0,10),yr=i=>new Date(D.d[i]*864e5).getUTCFullYear();
const vni=D.vni;const PRIME=new Set(JSON.parse(fs.readFileSync(WT+'scripts/prime-board.json')).ma);
const w={};new Function('window',fs.readFileSync(WT+'tongquan_data.js','utf8'))(w);const TT=new Map(w.TQ.tt.S.map(x=>[x[0],x[1]]));   // 1 = Tich cuc
const LOAI=new Set(['DCL','VC3','SSB','KHG','VPI']);
const I0=D.d.findIndex(d=>d>=Date.UTC(2016,0,1)/864e5);
// chuoi nen co giao dich cua tung ma
const SER={};for(const t in D.t){const x=D.t[t];const g=[],o=[],h=[],l=[],c=[],v=[];for(let k=0;k<x.c.length;k++){if(x.c[k]>0&&x.v[k]>0&&x.o[k]>0){g.push(x.s+k);o.push(x.o[k]);h.push(x.h[k]);l.push(x.l[k]);c.push(x.c[k]);v.push(x.v[k])}}if(c.length>80)SER[t]={g,o,h,l,c,v}}
function supertrend(s,P,M){const n=s.c.length,dir=new Int8Array(n),up=new Float64Array(n),dn=new Float64Array(n);let atr=0;
  for(let i=0;i<n;i++){const tr=i?Math.max(s.h[i]-s.l[i],Math.abs(s.h[i]-s.c[i-1]),Math.abs(s.l[i]-s.c[i-1])):s.h[i]-s.l[i];
    if(i<P){atr+=tr/P;if(i<P-1){dir[i]=0;continue}}else atr=(atr*(P-1)+tr)/P;
    const m=(s.h[i]+s.l[i])/2,bu=m+M*atr,bl=m-M*atr;
    if(i===P-1||dir[i-1]===0){up[i]=bu;dn[i]=bl;dir[i]=s.c[i]>m?1:-1;continue}
    up[i]=(bu<up[i-1]||s.c[i-1]>up[i-1])?bu:up[i-1];dn[i]=(bl>dn[i-1]||s.c[i-1]<dn[i-1])?bl:dn[i-1];
    dir[i]=dir[i-1]===-1?(s.c[i]>up[i-1]?1:-1):(s.c[i]<dn[i-1]?-1:1);}
  return dir}
function lenh(P,M,loc){const out=[];for(const t in SER){if(LOAI.has(t))continue;const s=SER[t],n=s.c.length,dir=supertrend(s,P,M);
  // GTGD TB20, MA50
  let sv=0,sm=0;const val=new Float64Array(n),ma=new Float64Array(n);for(let i=0;i<n;i++){sv+=s.c[i]*s.v[i];sm+=s.c[i];if(i>=20)sv-=s.c[i-20]*s.v[i-20];if(i>=50)sm-=s.c[i-50];val[i]=i>=19?sv/20/1e6:0;ma[i]=i>=49?sm/50:0}
  let i=P+1;while(i<n-1){ if(dir[i]===1&&dir[i-1]===-1&&s.g[i]>=I0&&val[i]>=15&&(!loc||loc(t,s,i,ma))){ const e=i+1; if(s.o[e]>=s.c[i]*1.065){i++;continue}
      let x=-1,j=i+1;for(;j<n-1;j++){ if(dir[j]===-1){ let k=Math.max(j+1,e+3); while(k<n&&s.h[k]===s.l[k]&&s.o[k]<=s.c[k-1]*0.9351)k++; if(k<n){x=k}break } }
      if(x<0){i=n;break}   // lenh chua dong: bo
      out.push({t,gi:s.g[e],gx:s.g[x],in:s.o[e],out:s.o[x],r:(s.o[x]/s.o[e]-1)*100-0.4,giu:x-e,val:val[i],tt:TT.get(iso(s.g[i])),prime:PRIME.has(t),y:yr(s.g[e])}); i=x; } else i++; } }
  return out.sort((a,b)=>a.gi-b.gi)}
const tk=a=>{if(!a.length)return 'n=0';const r=a.map(x=>x.r).sort((p,q)=>p-q),m=r.reduce((s,v)=>s+v,0)/r.length,W=r.filter(v=>v>0),Lo=r.filter(v=>v<=0);const sd=Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/r.length);
  return 'n='+String(a.length).padStart(5)+' | TB '+m.toFixed(2).padStart(6)+'% | trung vi '+r[r.length>>1].toFixed(2).padStart(6)+'% | thang '+(W.length/r.length*100).toFixed(0)+'% | lai TB +'+(W.reduce((s,v)=>s+v,0)/(W.length||1)).toFixed(1)+'% / lo TB '+(Lo.reduce((s,v)=>s+v,0)/(Lo.length||1)).toFixed(1)+'% | giu TB '+(a.reduce((s,x)=>s+x.giu,0)/a.length).toFixed(1)+' phien | t='+(m/(sd/Math.sqrt(r.length))).toFixed(1)};
module.exports={D,SER,supertrend,lenh,tk,iso,yr,vni,N,I0,PRIME,TT};
if(require.main===module){
  console.log('du lieu:',iso(0),'->',iso(N-1),'| ma:',Object.keys(SER).length);
  const A=lenh(10,2);console.log('\n== ST(10,2) tat ca lenh 2016–2026');console.log(tk(A));
  console.log('-- theo nam:');for(let y=2016;y<=2026;y++){const a=A.filter(x=>x.y===y);let v0=null,v1=null;for(let i=0;i<N;i++){if(yr(i)===y){if(v0==null)v0=vni[i-1]||vni[i];v1=vni[i]}}console.log(y,tk(a),'| VNI '+((v1/v0-1)*100).toFixed(0)+'%')}
  console.log('-- theo trang thai Toan canh luc co tin hieu:');console.log('Tich cuc  ',tk(A.filter(x=>x.tt===1)));console.log('con lai   ',tk(A.filter(x=>x.tt!=null&&x.tt!==1)));
  console.log('-- ma Prime :',tk(A.filter(x=>x.prime)));console.log('-- ngoai Prime:',tk(A.filter(x=>!x.prime)));
  console.log('-- GTGD >= 50 ty:',tk(A.filter(x=>x.val>=50)));
  // doi chung mua bua: cung tap (GTGD>=15), mua mo cua hom sau, giu H phien
  const H=A.map(x=>x.giu).sort((a,b)=>a-b)[A.length>>1];let rs=[];for(const t in SER){const s=SER[t],n=s.c.length;let sv=0;for(let i=0;i<n-H-2;i++){sv+=s.c[i]*s.v[i];if(i>=20)sv-=s.c[i-20]*s.v[i-20];if(i>=19&&s.g[i]>=I0&&sv/20/1e6>=15&&i%3===0)rs.push({r:(s.o[i+1+H]/s.o[i+1]-1)*100-0.4,giu:H})}}
  console.log('\n== Doi chung "mua bua" (giu '+H+' phien, cung tap ma):',tk(rs));
  console.log('\n== Bien the');console.log('ST(10,3)                 ',tk(lenh(10,3)));
  console.log('ST(10,2) + Toan canh Tich cuc',tk(A.filter(x=>x.tt===1)));
  console.log('ST(10,2) + gia > MA50    ',tk(lenh(10,2,(t,s,i,ma)=>ma[i]>0&&s.c[i]>ma[i])));
  fs.writeFileSync(__dirname+'/lenh.json',JSON.stringify(A));
}
