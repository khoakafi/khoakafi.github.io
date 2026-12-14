const {T,N,iso,vni,BO,KHONG,val20,D}=require('./lib.js');
// su kien sap: trong 20 phien gia giam >= 40%, VN-Index cung ky giam < 15%, GTGD TB20 truoc do >= 5 ty
const ev=[];
for(const t of Object.keys(T)){const x=T[t];let skip=0;
  for(let i=Math.max(x.s+260,260);i<N-1;i++){ if(i<skip)continue; const j=Math.min(N-1,i+20); if(!(x.cf[i]>0))continue;
    const r=x.cf[j]/x.cf[i]-1, rv=vni[j]/vni[i]-1; if((1+r)/(1+rv)-1<=-0.40&&rv>-0.10){ const v=val20(t,i); if(v>=5){
      // lui ve dinh gan nhat trong 10 phien truoc
      let k=i;for(let q=i-1;q>=i-10;q--)if(x.cf[q]>x.cf[k])k=q;
      let lo=k;for(let q=k;q<=Math.min(N-1,k+60);q++)if(x.cf[q]<x.cf[lo])lo=q;
      ev.push({t,i:k,d:iso(k),p:x.cf[k],val:+val20(t,k).toFixed(1),dd:+((x.cf[lo]/x.cf[k]-1)*100).toFixed(0),den:iso(lo),bo:BO.includes(t)?1:0}); skip=i+250; } } } }
ev.sort((a,b)=>a.i-b.i);
console.log('so su kien:',ev.length,'| ma:',new Set(ev.map(e=>e.t)).size,'| trong danh sach bo cung:',ev.filter(e=>e.bo).length);
const nam={};ev.forEach(e=>{const y=e.d.slice(0,4);nam[y]=(nam[y]||0)+1});console.log(JSON.stringify(nam));
ev.forEach(e=>console.log(e.d,e.t,D.san[e.t]||'',e.p.toFixed(2),'GTGD',e.val,'ty | giam',e.dd+'% den',e.den,e.bo?'[BO CUNG]':''));
require('fs').writeFileSync(__dirname+'/ev.json',JSON.stringify(ev));
