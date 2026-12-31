import { BK } from './aging';

export const HDR=["Şirket Kodu","Şirket Adı","Madde Kodu","Ürün Adı","Menşe","Proje No","Ambalaj","Gümrük","Miktar","Tesis","Tesis Adı","Depo","Ambar Adı","Parti No","L1","L1 Adı","L2","L2 Adı","L3","L3 Adı","L4","L4 Adı","L5","L5 Adı","Fiyat ₺","Fiyat $","PurchWEAV","PurchFIFO","PurchLIFO","ProdWEAV","ProdFIFO","ProdLIFO","Gün","Proje ID","Sorumlu","Kategori Müdürü","Sorumlu Adı","Kategori Müdürü Adı"];
export const NC=new Set([8,24,25,26,27,28,29,30,31,32]);
import { CGRP, CLL, COUNTRY_LL, gC, gCountry, gT } from '../demoWorld';
export { CGRP, CLL, COUNTRY_LL, gC, gCountry, gT };
export const gGrp=code=>{if(!code)return'Diğer';const u=code.toUpperCase().trim();return CGRP[u]||'Diğer';};

export function buildD(rows){
  const fm={},wm={};
  rows.forEach(r=>{const mi=r[8],ts=r[9],ta=r[10],dp=r[11],da=r[12],ua=r[3],fu=r[25],fifo=r[27];
    if(!fm[ts])fm[ts]={id:ts,n:ta,city:gC(ts,ta),type:gT(ts),q:0,v:0,ws:new Set(),ps:new Set(),td:0,tq:0};
    const f=fm[ts];f.q+=mi;f.v+=mi*fu;f.ws.add(dp);f.ps.add(ua);f.td+=mi*fifo;f.tq+=mi;
    const wk=ts+'|'+dp;if(!wm[wk])wm[wk]={fc:ts,id:dp,n:da,q:0,v:0,ps:new Set(),td:0,tq:0};
    const w=wm[wk];w.q+=mi;w.v+=mi*fu;w.ps.add(ua);w.td+=mi*fifo;w.tq+=mi;});
  const f=Object.values(fm).map(x=>({id:x.id,n:x.n,city:x.city,type:x.type,q:x.q,v:x.v,wc:x.ws.size,pc:x.ps.size,a:x.tq>0?Math.round(x.td/x.tq):0}));
  const w=Object.values(wm).map(x=>({fc:x.fc,id:x.id,n:x.n,q:x.q,v:x.v,pc:x.ps.size,a:x.tq>0?Math.round(x.td/x.tq):0}));
  const cm={};f.forEach(fc=>{const c=fc.city;if(!cm[c])cm[c]={n:c,q:0,v:0,fc:0,wc:0,fcs:[],td:0,tq:0};const o=cm[c];o.q+=fc.q;o.v+=fc.v;o.fc++;o.wc+=fc.wc;o.fcs.push(fc.id);o.td+=fc.a*fc.q;o.tq+=fc.q;});
  const ct=Object.values(cm).map(c=>{const ll=CLL[c.n]||[39,35];return{n:c.n,q:c.q,v:c.v,fc:c.fc,wc:c.wc,fcs:c.fcs,a:c.tq>0?Math.round(c.td/c.tq):0,lat:ll[0],lng:ll[1]};});
  const ag={};BK.forEach(b=>{ag[b.k]=0;});
  rows.forEach(r=>{const d=r[27],q=r[8];if(d<=30)ag['0-30']+=q;else if(d<=60)ag['31-60']+=q;else if(d<=90)ag['61-90']+=q;else if(d<=120)ag['91-120']+=q;else if(d<=180)ag['121-180']+=q;else if(d<=365)ag['181-365']+=q;else ag['365+']+=q;});
  const tQ=f.reduce((s,x)=>s+x.q,0),tV=f.reduce((s,x)=>s+x.v,0);
  return{f,w,ct,ag,s:{totalQty:tQ,totalVal:tV,facilityCount:f.length,whCount:w.length,prodCount:new Set(rows.map(r=>r[3])).size,avgAge:tQ>0?Math.round(f.reduce((s,x)=>s+x.a*x.q,0)/tQ):0,cityCount:ct.length}};
}

export function buildDWorld(rows){
  const fm={},wm={};
  rows.forEach(r=>{const mi=r[8],ts=r[9],ta=r[10],dp=r[11],da=r[12],ua=r[3],fu=r[25],fifo=r[27];
    if(!fm[ts])fm[ts]={id:ts,n:ta,country:gCountry(ts,ta),type:gT(ts),q:0,v:0,ws:new Set(),ps:new Set(),td:0,tq:0};
    const f=fm[ts];f.q+=mi;f.v+=mi*fu;f.ws.add(dp);f.ps.add(ua);f.td+=mi*fifo;f.tq+=mi;
    const wk=ts+'|'+dp;if(!wm[wk])wm[wk]={fc:ts,id:dp,n:da,q:0,v:0,ps:new Set(),td:0,tq:0};
    const w=wm[wk];w.q+=mi;w.v+=mi*fu;w.ps.add(ua);w.td+=mi*fifo;w.tq+=mi;});
  const f=Object.values(fm).map(x=>({id:x.id,n:x.n,country:x.country,type:x.type,q:x.q,v:x.v,wc:x.ws.size,pc:x.ps.size,a:x.tq>0?Math.round(x.td/x.tq):0}));
  const w=Object.values(wm).map(x=>({fc:x.fc,id:x.id,n:x.n,q:x.q,v:x.v,pc:x.ps.size,a:x.tq>0?Math.round(x.td/x.tq):0}));
  const cm={};f.forEach(fc=>{const c=fc.country;if(!cm[c])cm[c]={n:c,q:0,v:0,fc:0,wc:0,fcs:[],td:0,tq:0};const o=cm[c];o.q+=fc.q;o.v+=fc.v;o.fc++;o.wc+=fc.wc;o.fcs.push(fc.id);o.td+=fc.a*fc.q;o.tq+=fc.q;});
  const countries=Object.values(cm).map(c=>{const ll=COUNTRY_LL[c.n]||[20,0];return{n:c.n,q:c.q,v:c.v,fc:c.fc,wc:c.wc,fcs:c.fcs,a:c.tq>0?Math.round(c.td/c.tq):0,lat:ll[0],lng:ll[1]};});
  const ag={};BK.forEach(b=>{ag[b.k]=0;});
  rows.forEach(r=>{const d=r[27],q=r[8];if(d<=30)ag['0-30']+=q;else if(d<=60)ag['31-60']+=q;else if(d<=90)ag['61-90']+=q;else if(d<=120)ag['91-120']+=q;else if(d<=180)ag['121-180']+=q;else if(d<=365)ag['181-365']+=q;else ag['365+']+=q;});
  const tQ=f.reduce((s,x)=>s+x.q,0),tV=f.reduce((s,x)=>s+x.v,0);
  return{f,w,countries,ag,s:{totalQty:tQ,totalVal:tV,facilityCount:f.length,whCount:w.length,prodCount:new Set(rows.map(r=>r[3])).size,avgAge:tQ>0?Math.round(f.reduce((s,x)=>s+x.a*x.q,0)/tQ):0,countryCount:countries.length}};
}

export function getL2(rows,filterFn){
  const m={};
  rows.filter(filterFn).forEach(r=>{const l2=r[17]||'Diğer';const q=r[8];const v=r[8]*r[25];const fifo=r[27];if(!m[l2])m[l2]={n:l2,q:0,v:0,td:0,tq:0};m[l2].q+=q;m[l2].v+=v;m[l2].td+=q*fifo;m[l2].tq+=q;});
  return Object.values(m).map(x=>({n:x.n,q:Math.round(x.q),v:Math.round(x.v),a:x.tq>0?Math.round(x.td/x.tq):0})).sort((a,b)=>b.q-a.q);
}

export function agingOf(rows,facIds){
  const ag={};BK.forEach(b=>{ag[b.k]=0;});
  rows.filter(r=>facIds.includes(r[9])).forEach(r=>{const d=r[27],q=r[8];if(d<=30)ag['0-30']+=q;else if(d<=60)ag['31-60']+=q;else if(d<=90)ag['61-90']+=q;else if(d<=120)ag['91-120']+=q;else if(d<=180)ag['121-180']+=q;else if(d<=365)ag['181-365']+=q;else ag['365+']+=q;});
  return ag;
}

export function buildGroupPivot(rows,fn){
  const m={};
  rows.forEach(r=>{
    const g=fn(r)||'Diğer';
    const q=r[8];const d=r[27];const vl=r[8]*r[25];
    if(!m[g])m[g]={n:g,total:0,totalVal:0,td:0,ag:{}};
    BK.forEach(b=>{if(!m[g].ag[b.k])m[g].ag[b.k]=0;});
    m[g].total+=q;m[g].totalVal+=vl;m[g].td+=q*d;
    if(d<=30)m[g].ag['0-30']+=q;else if(d<=60)m[g].ag['31-60']+=q;else if(d<=90)m[g].ag['61-90']+=q;else if(d<=120)m[g].ag['91-120']+=q;else if(d<=180)m[g].ag['121-180']+=q;else if(d<=365)m[g].ag['181-365']+=q;else m[g].ag['365+']+=q;
  });
  return Object.values(m).map(x=>({...x,avg:x.total>0?Math.round(x.td/x.total):0})).sort((a,b)=>b.total-a.total);
}

export function buildPivot(rows,groupIdx,labelIdx){
  const m={};
  rows.forEach(r=>{
    const g=r[labelIdx]||r[groupIdx]||'Diğer';
    const q=r[8];const d=r[27];const vl=r[8]*r[25];
    if(!m[g])m[g]={n:g,total:0,totalVal:0,td:0,ag:{}};
    BK.forEach(b=>{if(!m[g].ag[b.k])m[g].ag[b.k]=0;});
    m[g].total+=q;m[g].totalVal+=vl;m[g].td+=q*d;
    if(d<=30)m[g].ag['0-30']+=q;else if(d<=60)m[g].ag['31-60']+=q;else if(d<=90)m[g].ag['61-90']+=q;else if(d<=120)m[g].ag['91-120']+=q;else if(d<=180)m[g].ag['121-180']+=q;else if(d<=365)m[g].ag['181-365']+=q;else m[g].ag['365+']+=q;
  });
  return Object.values(m).map(x=>({...x,avg:x.total>0?Math.round(x.td/x.total):0})).sort((a,b)=>b.total-a.total);
}
