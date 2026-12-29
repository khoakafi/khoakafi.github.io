const {D,SER,lenh,tk,iso,yr,vni,N,I0,PRIME,TT}=require('./st.js');
const CF={};function cf(t){if(CF[t])return CF[t];const s=SER[t],a=new Float64Array(N);let k=0,last=0;for(let i=0;i<N;i++){while(k<s.g.length&&s.g[k]<=i){last=s.c[k];k++}a[i]=last}return CF[t]=a}
function danhMuc(A,SLOT=10,ten=''){const byIn=new Map();A.forEach(x=>{if(!byIn.has(x.gi))byIn.set(x.gi,[]);byIn.get(x.gi).push(x)});
  const i0=A.length?A[0].gi-1:0;let cash=1,pos=[],nav=1,peak=1,mdd=0,expo=0,days=0,n=0;const navs=[];const yNav={};
  for(let i=i0;i<N;i++){
    // ban o gia mo cua
    pos=pos.filter(p=>{if(p.x.gx===i){cash+=p.von*(p.x.out/p.x.in)*(1-0.004);return false}return true});
    const c=(byIn.get(i)||[]).slice().sort((a,b)=>b.val-a.val);for(const x of c){if(pos.length>=SLOT)break;if(pos.some(p=>p.x.t===x.t))continue;const von=Math.min(cash,nav/SLOT);if(von<nav/SLOT*0.5)break;cash-=von;pos.push({x,von});n++}
    let v=cash;for(const p of pos){v+=p.von*(cf(p.x.t)[i]/p.x.in)}nav=v;if(nav>peak)peak=nav;const dd=nav/peak-1;if(dd<mdd)mdd=dd;expo+=(nav-cash)/nav;days++;navs.push(nav);const y=yr(i);if(!yNav[y])yNav[y]=[nav,nav];yNav[y][1]=nav;}
  const nam=days/250,cagr=(Math.pow(nav,1/nam)-1)*100;let vp=vni[i0],vm=0,pk=0;for(let i=i0;i<N;i++){if(vni[i]>pk)pk=vni[i];const d=vni[i]/pk-1;if(d<vm)vm=d}
  console.log(ten.padEnd(34),'lai kep '+cagr.toFixed(1)+'%/nam | tong '+((nav-1)*100).toFixed(0)+'% | sut lon nhat '+(mdd*100).toFixed(0)+'% | ty le von dung TB '+(expo/days*100).toFixed(0)+'% | so lenh '+n,'|| VNI '+((Math.pow(vni[N-1]/vp,1/nam)-1)*100).toFixed(1)+'%/nam, sut '+(vm*100).toFixed(0)+'%');
  let prev=1;const ys=Object.keys(yNav).sort();console.log('   theo nam:',ys.map(y=>{const r=(yNav[y][1]/prev-1)*100;prev=yNav[y][1];return y+' '+(r>=0?'+':'')+r.toFixed(0)+'%'}).join(' | '));return {cagr,mdd}}
const A=lenh(10,2);
danhMuc(A,10,'ST(10,2) 10 ma x 10%');
danhMuc(A.filter(x=>x.tt===1),10,'ST(10,2) chi khi Toan canh Tich cuc');
danhMuc(A.filter(x=>x.prime),10,'ST(10,2) chi ma Prime');
danhMuc(A.filter(x=>x.prime&&x.tt===1),10,'ST(10,2) Prime + Tich cuc');
danhMuc(A,5,'ST(10,2) 5 ma x 20%');
danhMuc(lenh(10,3),10,'ST(10,3) 10 ma x 10%');
// VNI theo nam
let o=[];for(let y=2017;y<=2026;y++){let a=null,b=null;for(let i=A[0].gi-1;i<N;i++)if(yr(i)===y){if(a==null)a=vni[i-1]||vni[i];b=vni[i]}o.push(y+' '+((b/a-1)*100).toFixed(0)+'%')}console.log('VN-Index theo nam:',o.join(' | '));console.log('bat dau',iso(A[0].gi-1));
// phan bo so phien giu
const g=A.map(x=>x.giu).sort((a,b)=>a-b);const q=p=>g[Math.floor(g.length*p)];console.log('so phien giu: 25%',q(.25),'trung vi',q(.5),'75%',q(.75),'90%',q(.9));
// lenh giu ngan (<=5 phien) vs dai
console.log('giu <= 5 phien:',tk(A.filter(x=>x.giu<=5)));console.log('giu 6-15     :',tk(A.filter(x=>x.giu>5&&x.giu<=15)));console.log('giu > 15     :',tk(A.filter(x=>x.giu>15)));
