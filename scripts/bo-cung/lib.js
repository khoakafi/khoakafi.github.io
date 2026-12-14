const z=require('zlib'),fs=require('fs');
const D=JSON.parse(z.gunzipSync(fs.readFileSync(__dirname+'/gia.json.gz')));
const N=D.d.length, iso=i=>new Date(D.d[i]*864e5).toISOString().slice(0,10);
// trai ra theo lich chung: c[i]=0 neu khong giao dich
const T={};for(const t of Object.keys(D.t)){const x=D.t[t];const mk=a=>{const o=new Float64Array(N);for(let k=0;k<a.length;k++)o[x.s+k]=a[k];return o};T[t]={c:mk(x.c),h:mk(x.h),l:mk(x.l),v:mk(x.v),s:x.s};
  // dien gia dong cua cho phien khong co lenh (giu gia truoc)
  const c=T[t].c;const cf=new Float64Array(N);let last=0;for(let i=0;i<N;i++){if(c[i]>0)last=c[i];cf[i]=last}T[t].cf=cf;}
const vni=Float64Array.from(D.vni);
const BO=['DCL','VC3','SSB','KHG','VPI','CTF','KOS','TAL','KSF','VTZ','MZG','HHP','MST','CDC','VVS','TDP','NAF','TIG','VFS','KLB','HNG','F88'];
const KHONG=['BAF','SBT','GEE','HHS','NVB','VAB','BVB','DXS','TVN'];
const val20=(t,i)=>{const x=T[t];let s=0;for(let k=i-19;k<=i;k++)s+=x.v[k]*x.cf[k];return s/20/1e6};   // ty dong
module.exports={D,T,N,iso,vni,BO,KHONG,val20};
