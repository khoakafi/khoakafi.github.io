const {T,N,iso,vni,BO,KHONG,val20,D}=require('./lib.js');
const rv=new Float64Array(N);for(let i=1;i<N;i++)rv[i]=vni[i]/vni[i-1]-1;
function feat(t,i){const x=T[t];if(i-250<x.s||!(x.cf[i-250]>0))return null;
  // corr/beta 120 phien
  let n=0,sx=0,sy=0,sxx=0,syy=0,sxy=0,path=0;const W=120;
  for(let k=i-W+1;k<=i;k++){const a=x.cf[k]/x.cf[k-1]-1,b=rv[k];n++;sx+=a;sy+=b;sxx+=a*a;syy+=b*b;sxy+=a*b;path+=Math.abs(x.cf[k]-x.cf[k-1]);}
  const cov=sxy/n-sx/n*sy/n,va=sxx/n-(sx/n)**2,vb=syy/n-(sy/n)**2;const corr=va>0&&vb>0?cov/Math.sqrt(va*vb):0,beta=vb>0?cov/vb:0;
  const er=path>0?Math.abs(x.cf[i]-x.cf[i-W])/path:0;
  // 3 ngay xau nhat cua VNI trong 120 phien
  const ks=[];for(let k=i-W+1;k<=i;k++)ks.push(k);ks.sort((a,b)=>rv[a]-rv[b]);let ms=0,mv=0;for(const k of ks.slice(0,3)){ms+=x.cf[k]/x.cf[k-1]-1;mv+=rv[k]}
  const bat3=mv<0?ms/mv:1;
  // KL deu: he so bien thien KL 60 phien
  let vs=0,vss=0;for(let k=i-59;k<=i;k++){vs+=x.v[k];vss+=x.v[k]*x.v[k]}const vm=vs/60,vcv=vm>0?Math.sqrt(Math.max(0,vss/60-vm*vm))/vm:9;
  // sut giam lon nhat 250 phien
  let pk=0,mdd=0;for(let k=i-250;k<=i;k++){if(x.cf[k]>pk)pk=x.cf[k];const d=x.cf[k]/pk-1;if(d<mdd)mdd=d}
  return {corr,beta,er,bat3,vcv,mdd,run250:x.cf[i]/x.cf[i-250]-1,run120:x.cf[i]/x.cf[i-120]-1,val:val20(t,i)};}
function sap(t,i,H=60){const x=T[t];let m=0;for(let j=1;j<=H&&i+j<N;j++){const r=(x.cf[i+j]/x.cf[i])/(vni[i+j]/vni[i])-1;if(r<m)m=r}return m;}
module.exports={feat,sap};
if(require.main===module){
  const rows=[];for(const t of Object.keys(T)){for(let i=260+(t.charCodeAt(0)%10);i<N-60;i+=10){const x=T[t];if(i-250<x.s)continue;if(val20(t,i)<5)continue;const f=feat(t,i);if(!f)continue;rows.push({t,i,y:+iso(i).slice(0,4),m:sap(t,i),...f});}}
  console.log('mau:',rows.length,'| sap >=40%:',rows.filter(r=>r.m<=-0.4).length,(rows.filter(r=>r.m<=-0.4).length/rows.length*100).toFixed(2)+'%');
  const gd=r=>r.y<=2021?'2019-21':r.y===2022?'2022':'2023-26';
  const bang=(ten,fn)=>{const g={};rows.forEach(r=>{const k=fn(r);if(k==null)return;const p=gd(r);for(const kk of [k+'|'+p,k+'|TAT CA']){g[kk]=g[kk]||[0,0,0];g[kk][0]++;if(r.m<=-0.4)g[kk][1]++;if(r.m<=-0.25)g[kk][2]++}});
    console.log('\n== '+ten);const ks=[...new Set(Object.keys(g).map(k=>k.split('|')[0]))].sort();for(const k of ks){console.log(k.padEnd(22),['2019-21','2022','2023-26','TAT CA'].map(p=>{const a=g[k+'|'+p]||[0,0,0];return (p+': n='+a[0]+' sap40='+(a[0]?(a[1]/a[0]*100).toFixed(1):'-')+'% sap25='+(a[0]?(a[2]/a[0]*100).toFixed(1):'-')+'%').padEnd(46)}).join(''))}};
  bang('H1 corr120',r=>r.corr<0.1?'a <0.10':r.corr<0.25?'b 0.10-0.25':r.corr<0.4?'c 0.25-0.40':r.corr<0.55?'d 0.40-0.55':'e >=0.55');
  bang('H2 run250',r=>r.run250<0?'a <0':r.run250<0.3?'b 0-30%':r.run250<0.8?'c 30-80%':r.run250<1.5?'d 80-150%':'e >=150%');
  bang('H3 bat3 (giam theo 3 ngay xau nhat)',r=>r.bat3<0.33?'a <0.33':r.bat3<0.66?'b 0.33-0.66':r.bat3<1?'c 0.66-1':'d >=1');
  bang('H4 er120',r=>r.er<0.1?'a <0.10':r.er<0.2?'b 0.10-0.20':r.er<0.35?'c 0.20-0.35':'d >=0.35');
  bang('H5 corr<0.25 & run250>=80%',r=>(r.corr<0.25&&r.run250>=0.8)?'CO':'khong');
  bang('GTGD',r=>r.val<15?'a 5-15':r.val<50?'b 15-50':r.val<150?'c 50-150':'d >=150');
  bang('san',r=>D.san[r.t]||'?');
  require('fs').writeFileSync(__dirname+'/rows.json',JSON.stringify(rows.map(r=>[r.t,r.i,+r.m.toFixed(3),+r.corr.toFixed(3),+r.run250.toFixed(3),+r.bat3.toFixed(2),+r.er.toFixed(3),+r.val.toFixed(1),+r.beta.toFixed(2),+r.vcv.toFixed(2),+r.mdd.toFixed(3),+r.run120.toFixed(3)])));
}
