// Chot so B* mot nam da khep bang chinh phep tinh cua trang web (chay Chromium voi gia dchart that lay tu gia.json.gz).
// node chot.js <thu muc web> <gia.json.gz> [GHI=1 de ghi file]
const {chromium}=require('playwright');const fs=require('fs'),z=require('zlib');const S=__dirname;const WT=process.argv[2],GZ=process.argv[3];
const D=JSON.parse(z.gunzipSync(fs.readFileSync(GZ)));
const fake=sym=>{const x=sym==='VNINDEX'?null:D.t[sym];const o={s:'ok',t:[],o:[],h:[],l:[],c:[],v:[]};if(sym==='VNINDEX'){D.d.forEach((d,i)=>{if(D.vni[i]!=null){o.t.push(d*86400);o.c.push(D.vni[i]);o.o.push(D.vni[i]);o.h.push(D.vni[i]);o.l.push(D.vni[i]);o.v.push(1)}});return o}
  if(!x)return {s:'no_data'};for(let k=0;k<x.c.length;k++){if(x.c[k]>0){o.t.push(D.d[x.s+k]*86400);o.o.push(x.o[k]);o.h.push(x.h[k]);o.l.push(x.l[k]);o.c.push(x.c[k]);o.v.push(x.v[k])}}return o};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
await p.route(/^(?!http:\/\/localhost)/,r=>{const u=r.request().url();
  if(/lightweight-charts/.test(u))return r.fulfill({path:S+'/npmc/node_modules/lightweight-charts/dist/lightweight-charts.standalone.production.js',contentType:'application/javascript'});
  if(/chart\.umd/.test(u))return r.fulfill({path:S+'/npmc/node_modules/chart.js/dist/chart.umd.js',contentType:'application/javascript'});
  if(/dchart.*history/.test(u)){const sy=(u.match(/symbol=([A-Z0-9]+)/)||[])[1];return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(fake(sy))})}
  return r.abort()});
await p.goto('http://localhost:8766/');await p.waitForTimeout(6000);
const kq=await p.evaluate(()=>{const B=window.__bstar,S=B.S,C=window.BSTAR_CURVE;if(!S.ready)return {loi:'chua san sang'};
  const gia=(t,d)=>{const x=S.px[t];return x&&x.mp[d]};const cal=S.vni.ds.filter(d=>d>C.end);const ds=B.deals().filter(d=>d.bdate>C.end);const by={};ds.forEach(d=>(by[d.bdate]=by[d.bdate]||[]).push(d));
  let nav=C.nav;const unit=0.25*C.eq0;let opn=(C.carry||[]).map(c=>({t:c.t,px:c.px,cost:c.cost,cur:c.cost,sdate:c.s}));const FEE=0.004,MR=0.13/250;
  const wk=d=>{const x=new Date(d+'T00:00:00Z');const day=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-day+3);return x.toISOString().slice(0,10)};const live=[],closed=[],bo=[];let eq=0;
  for(let i=0;i<cal.length;i++){const d=cal[i];const still=[];for(const q of opn){const px=gia(q.t,d);if(px>0)q.cur=q.cost*px/q.px;if(q.sdate===d){const pnl=q.cur-q.cost-q.cost*FEE;nav+=pnl;closed.push(pnl/q.cost*100)}else still.push(q)}opn=still;
    (by[d]||[]).forEach(tr=>{const px=gia(tr.t,d);if(!(px>0)){bo.push(tr.t+' '+d);return}opn.push({t:tr.t,px,cost:unit,cur:unit,sdate:tr.sdate})});
    const inv=opn.reduce((a,q)=>a+q.cost,0);if(inv>nav)nav-=(inv-nav)*MR;eq=nav+opn.reduce((a,q)=>a+q.cur-q.cost,0);const last=i===cal.length-1||wk(cal[i+1])!==wk(d);if(last)live.push([d,+(eq-100).toFixed(2),+((S.vni.mp[d]/C.vni0-1)*100).toFixed(2)])}
  const cv=B.curve(),web=cv.slice(C.pts.length);const st=B.stats(cv);
  const deals=ds.map(d=>({t:d.t,b:d.bdate,s:d.sdate,bp:gia(d.t,d.bdate),sp:d.sdate?gia(d.t,d.sdate):null}));
  return {thieu:S.thieu,cal:[cal[0],cal[cal.length-1],cal.length],nav,eq,unit,carry:opn.map(q=>({t:q.t,px:q.px,cost:+q.cost.toFixed(3),s:q.sdate||null})),live,closed,bo,khopWeb:JSON.stringify(live)===JSON.stringify(web),nWeb:web.length,book:B.live(+cal[cal.length-1].slice(0,4)),deals,st,liveClosed:S.liveClosed.length}});
console.log(JSON.stringify({thieu:kq.thieu,cal:kq.cal,nav:kq.nav,eq:kq.eq,carry:kq.carry,bo:kq.bo,khopWeb:kq.khopWeb,soDiem:kq.live&&kq.live.length,diemCuoi:kq.live&&kq.live[kq.live.length-1],dong:kq.closed&&kq.closed.length,st:kq.st}));
console.log('book',JSON.stringify(kq.book));
fs.writeFileSync(S+'/chot-kq.json',JSON.stringify(kq));await b.close();})();
