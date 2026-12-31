// Stok hesapları: satır dizisinden (HDR sırası) tesis, depo, şehir, ülke ve yaş dağılımı. Yalnız hesap; çizim ve renk yok.
import { BK } from './aging';

export const HDR=["Şirket Kodu","Şirket Adı","Madde Kodu","Ürün Adı","Menşe","Proje No","Ambalaj","Gümrük","Miktar","Tesis","Tesis Adı","Depo","Ambar Adı","Parti No","L1","L1 Adı","L2","L2 Adı","L3","L3 Adı","L4","L4 Adı","L5","L5 Adı","Fiyat ₺","Fiyat $","PurchWEAV","PurchFIFO","PurchLIFO","ProdWEAV","ProdFIFO","ProdLIFO","Gün","Proje ID","Trader","Ana Trader","Trader Adı","Ana Trader Adı"];
export const NC=new Set([8,24,25,26,27,28,29,30,31,32]);
export const CTM={"ADN":"Adana","ADP":"Adapazarı","BND":"Bandırma","BRS":"Bursa","CRM":"Çorum","EDN":"Edirne","GZT":"Gaziantep","GRS":"Giresun","HTY":"Hatay","ISK":"İskenderun","DTC":"İstanbul","DISTICARET":"İstanbul","IST":"İstanbul","IZM":"İzmir","KRM":"Karaman","KON":"Konya","MRS":"Mersin","MUS":"Muş","ORD":"Ordu","SMS":"Samsun","TKR":"Tekirdağ","KOC":"Kocaeli","TRB":"Trabzon","SILAM":"Samsun","TRY-BND":"Bandırma","TRY-CRM":"Çorum","TRY-DTS":"İstanbul","TRY-GYM":"Gaziantep","TRY-GZT":"Gaziantep","TRY-IST":"İstanbul","TRY-MRS":"Mersin","TRY-SLM":"Bandırma","TRY-SDN":"İstanbul","YLD-KON":"Konya","YLD-MUS":"Muş","YLD-TKD":"Tekirdağ"};
export const CLL={"Adana":[37,35.33],"Adapazarı":[40.68,30.4],"Bandırma":[40.35,27.97],"Bursa":[40.19,29.06],"Çorum":[40.55,34.96],"Edirne":[41.68,26.56],"Gaziantep":[37.07,37.38],"Giresun":[40.91,38.39],"Hatay":[36.2,36.16],"İskenderun":[36.59,36.17],"İstanbul":[41.01,28.98],"İzmir":[38.42,27.14],"Karaman":[37.18,33.23],"Konya":[37.87,32.48],"Mersin":[36.81,34.64],"Muş":[38.74,41.49],"Ordu":[40.99,37.88],"Samsun":[41.29,36.33],"Tekirdağ":[41.0,27.52],"Kocaeli":[40.76,29.92],"Trabzon":[41.0,39.72]};
// Tesis adı override'ları — kod CTM/FCTM'de yanlış prefix'e eşlense bile ad üzerinden zorla doğru yere koy
// Eklendikçe burayı genişlet: rx tesis adında match ediyorsa city/country zorlanır
export const FAC_NAME_OVERRIDES=[
  {rx:/\bTREBIL\b/i,  city:'Yurtdışı', country:'Irak'},     // TRB→Trabzon çakışması
  {rx:/TYRO Bursa/i,    city:'Bursa',   country:'Türkiye'},  // SILAM→Samsun çakışması
];
export const facOverride=name=>{if(!name)return null;for(const o of FAC_NAME_OVERRIDES)if(o.rx.test(name))return o;return null;};
export const gC=(c,name)=>{const ov=facOverride(name);if(ov)return ov.city;if(CTM[c])return CTM[c];const p=c.split('-')[0];return CTM[p]||Object.entries(CTM).find(([k])=>c.includes(k))?.[1]||'Yurtdışı';};
export const gT=c=>{if(!c)return'dis';const u=c.toUpperCase();if(u.includes('FSN'))return'fason';if(u==='DISTICARET'||u.includes('DTC'))return'disticaret';if(u.startsWith('TRY-')||u.startsWith('YLD-'))return'own';return'dis';};
export const CGRP={'TAND':'TYRO Anadolu','TGFZ':'TYRO Anadolu','TSHY':'TYRO Anadolu','DNSG':'TYRO Anadolu','DPFZ':'TYRO Anadolu','THSG':'TYRO Anadolu','DANE':'TYRO Anadolu','ENUT':'TYRO Anadolu','LNUT':'TYRO Anadolu','LNCN':'TYRO Anadolu','DLDN':'TYRO Anadolu','LNFZ':'TYRO Anadolu','LSGA':'TYRO Anadolu','DYLD':'TYRO Anadolu','DLDP':'TYRO Anadolu','TSRY':'TYRO Anadolu','SUHO':'TYRO Emerging Markets','SAMA':'TYRO Emerging Markets','MESQ':'TYRO Emerging Markets','MFZC':'TYRO Emerging Markets','HFLT':'TYRO Emerging Markets','HNLT':'TYRO Emerging Markets','TOGO':'TYRO Emerging Markets','TGAN':'TYRO Emerging Markets','GANA':'TYRO Emerging Markets','NOVA':'TYRO Emerging Markets','TNGA':'TYRO Emerging Markets','DMES':'TYRO Emerging Markets','DTRK':'TYRO Emerging Markets','DARG':'TYRO Emerging Markets','AFZE':'TYRO Emerging Markets','SARG':'TYRO Emerging Markets','TARG':'TYRO Emerging Markets','MERC':'TYRO Emerging Markets','VMES':'TYRO Emerging Markets','TMES':'TYRO Emerging Markets','SRCA':'TYRO Organics','SRNL':'TYRO Organics','SRUS':'TYRO Organics','SRDE':'TYRO Organics','SRIL':'TYRO Organics','GPOR':'TYRO Organics','GLON':'TYRO Organics','DSSM':'TYRO Organics','DDIA':'TYRO Organics','DSSA':'TYRO Organics','DIAS':'TYRO Organics','TTEC':'TYRO Strategic Services','DNAI':'TYRO Strategic Services','DTFZ':'TYRO Strategic Services','EDGA':'TYRO Energy','EGNY':'TYRO Energy','EGNS':'TYRO Energy','EHUR':'TYRO Energy','ENIL':'TYRO Energy','EOKL':'TYRO Energy','EOZB':'TYRO Energy','ESFZ':'TYRO Energy','ETRY':'TYRO Energy','DTGT':'TYRO Energy','EYIL':'TYRO Energy','EYZY':'TYRO Energy','ASET':'TYRO Holding','DHDG':'TYRO Holding','MAEP':'TYRO Holding','MEFA':'TYRO Holding','DTMX':'TYRO Holding'};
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

// ── Emerging Markets: Ülke bazlı mapping ──
// Uluslararası tesis kodu → Ülke (gerçek ERP verisinden)
export const FCTM={
  // ABD
  'ALEX':'ABD','ARMIL':'ABD','BWC':'ABD','BORD':'ABD','BRIDG':'ABD','CHERO':'ABD','COLDZ':'ABD','COLU':'ABD','COZAD':'ABD','DEJON':'ABD','DELTA':'ABD','DESM':'ABD','ECHO':'ABD','FIVER':'ABD','GALVA':'ABD','GLADS':'ABD','GRAN':'ABD','GROV':'ABD','HAMM':'ABD','HERC':'ABD','HUNT':'ABD','LANG':'ABD','LATHR':'ABD','LONGB':'ABD','MANLY':'ABD','MANOR':'ABD','MHC':'ABD','MARSE':'ABD','NEWC':'ABD','NOLA3':'ABD','NOLA4':'ABD','NOLA5':'ABD','NOLA6':'ABD','NOLA7':'ABD','NOLA8':'ABD','OAK':'ABD','ONT':'ABD','OTT':'ABD','TYRO ORGANICS':'ABD','PASA':'ABD','PENN':'ABD','PHIL':'ABD','PHOE':'ABD','PLEAS':'ABD','PROG':'ABD','RED':'ABD','ROCH':'ABD','SIOUX':'ABD','SUMN':'ABD','SWEDE':'ABD','VALLA':'ABD','VANCO':'ABD','WILM':'ABD','BOONE':'ABD','BOON':'ABD','SRUS':'ABD','LEBAN':'ABD','ALTAS':'ABD',
  // Kanada
  'AUS':'Kanada','GNGT':'Kanada','HEP':'Kanada','MONTR':'Kanada','MONTPORT':'Kanada','REG':'Kanada','SAS':'Kanada','VANC':'Kanada','VANCP':'Kanada','VANCY':'Kanada',
  // Avrupa
  'ANTW':'Belçika','CALINESTI':'Romanya','MARACINENI':'Romanya','GBI':'Romanya',
  // Orta Doğu / Irak
  'BBL':'Irak','BGD':'Irak','BSR':'Irak','KBR':'Irak','KUT':'Irak','NJF':'Irak','DHK':'Irak','DUHOK':'Irak','ERB':'Irak','ERBIL':'Irak','MSL':'Irak','MOSUL':'Irak','SLM':'Irak',
  // Afrika
  'GHANA':'Gana',
  // Özel Türk kodları (TRY- prefix ama yurtdışı)
  'TRY-SDN':'Sudan',
  // Sistem kodları → Diğer
  'P2SALE':'Diğer','IMPORT':'Diğer','INTER':'Diğer','VSL':'Diğer','RJCT':'Diğer','Cust Site':'Diğer'
};
export const COUNTRY_LL={
  'Türkiye':[39,35],'ABD':[39,-98],'Kanada':[56,-106],'Belçika':[50.8,4.4],'Romanya':[46,25],
  'Irak':[33,44],'Gana':[7.9,-1],'Sudan':[15.6,32.5],
  'Diğer':[18,-30]
};
// ABD eyalet ve Kanada il kodları — tesis adından ülke tespiti için
export const US_STATES=new Set(['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']);
export const CA_PROVS=new Set(['AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','PQ','QC','SK','YT']);

export const gCountry=(code,name)=>{
  // 0. Tesis adı override — kod Türkçe prefix'le çakışan tesisler (örn: TRB→TYRO Irak Irak, SILAM→TYRO Bursa Bursa)
  const ov=facOverride(name);if(ov)return ov.country;
  // 1. Tam kodu FCTM'de ara
  if(FCTM[code])return FCTM[code];
  // 2. Tam kodu CTM'de ara (Türkiye)
  if(CTM[code])return'Türkiye';
  const p=code.split('-')[0];
  // 3. Prefix'i FCTM'de ara
  if(FCTM[p])return FCTM[p];
  // 4. Prefix'i CTM'de ara
  if(CTM[p])return'Türkiye';
  // 5. Akıllı fallback: tesis adından eyalet/il kodu tespit et
  // Örn: "Boone, IA - AgCertain..." → IA = Iowa = ABD
  // Örn: "Vancouver, BC - CN Intermodal..." → BC = British Columbia = Kanada
  if(name){
    const m=name.match(/,\s*([A-Z]{2})\s*[-–—]/);
    if(m){
      if(US_STATES.has(m[1]))return'ABD';
      if(CA_PROVS.has(m[1]))return'Kanada';
    }
    // İsim içinde ülke ipuçları
    const u=name.toUpperCase();
    if(u.includes('GHANA'))return'Gana';
    if(u.includes('IRAQ')||u.includes('IRAK'))return'Irak';
    if(u.includes('SUDAN'))return'Sudan';
    if(u.includes('ROMANIA')||u.includes('ROMANYA'))return'Romanya';
  }
  return'Diğer';
};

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
