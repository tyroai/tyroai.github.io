import { MEASURE } from '../demoSets';
const dec = (n, d = 1) => n.toFixed(d).replace('.', ',');
const TR = new Intl.NumberFormat('tr-TR');
export const fN = (n) => TR.format(Math.round(n));
const LEAN = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const lean = (x) => LEAN.format(Math.abs(x) < 100 ? x : Math.round(x));
export const fmt = (n) => (n >= 1e12 ? lean(n / 1e12) + ' Tn' : n >= 1e9 ? lean(n / 1e9) + ' Mr' : n >= 1e6 ? lean(n / 1e6) + ' Mn' : n >= 1e3 ? lean(n / 1e3) + ' bin' : String(Math.round(n)));
const KILO = MEASURE.code === 'KG', big = (v) => { const t = v / 1e6; return (Math.abs(t) < 10 ? t.toFixed(1) : t.toFixed(0)).replace('.', ',').replace('-', '−'); };
export const fmtTon = KILO
  ? (n) => { const t = n / 1000; return t >= 1e6 ? lean(t / 1e6) + ' Mn ton' : t >= 1e3 ? lean(t / 1e3) + ' bin ton' : t >= 1 ? Math.round(t) + ' ton' : fN(n) + ' kg'; }
  : (n) => fmt(n) + ' ' + MEASURE.word;
export const shortTon = fmtTon;
export const barTon = KILO ? (n) => (n >= 1e6 ? fmt(n / 1000) : fmtTon(n)) : fmt;
/** Aylık sütunların ölçeği: [panelde yazan birim, sütunun tepesindeki rakam] */
export const columnScale = (max) => (KILO
  ? max >= 1e6 ? ['bin ton', big] : ['ton', (v) => fN(v / 1000)]
  : max >= 2e6 ? ['Mn ' + MEASURE.word, big] : max >= 2e4 ? ['bin ' + MEASURE.word, (v) => fN(v / 1000)] : [MEASURE.word, fN]);
export const shortNum = fmt;
export const pct = (n, d = 1) => '%' + new Intl.NumberFormat('tr-TR', { maximumFractionDigits: d }).format(n);
export const splitUnit = (s) => { const i = s.search(/\s/); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
