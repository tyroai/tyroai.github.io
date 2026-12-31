// Eğilim noktaları: her ay için ilk haftanın anlık görüntüsü, son ay için en güncel olanı.
export const MONTHS_TR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
export const QUARTERS_TR=['Q1 (Oca-Mar)','Q2 (Nis-Haz)','Q3 (Tem-Eyl)','Q4 (Eki-Ara)'];

// Trend helper: her ay için ilk haftanın (day<=7) en erken snapshot'ı.
// İstisna: verideki en güncel ay için ilk hafta yerine en güncel reportdate kullanılır.
export function getMonthlyPoints(trendRaw, year){
  let maxP=null;
  for(const d of trendRaw){if(!maxP||String(d.date)>String(maxP.date))maxP=d;}
  const maxDt=maxP?new Date(maxP.date):null;
  const maxYear=maxDt?maxDt.getFullYear():null;
  const maxMonth=maxDt?maxDt.getMonth():null;
  const out=[];
  for(let m=0;m<12;m++){
    const isLatest=year===maxYear&&m===maxMonth;
    if(isLatest&&maxP){
      out.push({label:MONTHS_TR[m],date:maxP.date,value:maxP.value,recordCount:maxP.recordCount,month:m,year,isLatest:true});
      continue;
    }
    const candidates=trendRaw.filter(d=>{const dt=new Date(d.date);return dt.getFullYear()===year&&dt.getMonth()===m&&dt.getDate()<=7;});
    candidates.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const p=candidates[0];
    out.push({label:MONTHS_TR[m],date:p?.date||null,value:p?p.value:null,recordCount:p?p.recordCount:null,month:m,year});
  }
  return out;
}
export function getQuarterlyPoints(trendRaw, year){
  const monthly=getMonthlyPoints(trendRaw,year);
  return [0,3,6,9].map((sm,qi)=>{const p=monthly[sm];return{label:QUARTERS_TR[qi],date:p.date,value:p.value,recordCount:p.recordCount,quarter:qi,year};});
}
export function getYearlyPoints(trendRaw){
  const years=[...new Set(trendRaw.map(d=>new Date(d.date).getFullYear()))].sort();
  return years.map(y=>{
    const inYear=trendRaw.filter(d=>new Date(d.date).getFullYear()===y).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const janFirstWeek=inYear.filter(d=>{const dt=new Date(d.date);return dt.getMonth()===0&&dt.getDate()<=7;});
    const p=janFirstWeek[0]||inYear[0];
    return{label:String(y),date:p?.date||null,value:p?p.value:null,recordCount:p?p.recordCount:null,year:y};
  });
}
