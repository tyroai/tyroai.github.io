// Sayı biçimleri (Türkçe): ondalık virgül, binlik nokta.
const dec = (n, d = 1) => n.toFixed(d).replace('.', ',');
const TR = new Intl.NumberFormat('tr-TR');   // tek biçimleyici: her çağrıda kurmak büyük tabloda saniyeler alıyor
export const fN = (n) => TR.format(Math.round(n));
export const fmt = (n) => (n >= 1e12 ? dec(n / 1e12) + ' Trilyon' : n >= 1e9 ? dec(n / 1e9) + ' Milyar' : n >= 1e6 ? dec(n / 1e6) + ' Milyon' : n >= 1e3 ? dec(n / 1e3) + ' Bin' : String(Math.round(n)));
export const fmtTon = (n) => { const t = n / 1000; return t >= 1e6 ? dec(t / 1e6) + ' Milyon Ton' : t >= 1e3 ? dec(t / 1e3) + ' Bin Ton' : t >= 1 ? Math.round(t) + ' Ton' : fN(n) + ' kg'; };
const lean = (x) => (x < 100 ? dec(x) : x.toFixed(0));
/** Kısa etiketler (grafik ve harita): "1,5 Mn t", "13,9 Bin t", "12 t" */
export const shortTon = (n) => { const t = n / 1000; return t >= 1e6 ? dec(t / 1e6) + ' Mn t' : t >= 1e3 ? lean(t / 1e3) + ' Bin t' : t >= 1 ? Math.round(t) + ' t' : Math.round(n) + ' kg'; };
export const shortNum = (n) => (n >= 1e9 ? dec(n / 1e9) + ' Mr' : n >= 1e6 ? dec(n / 1e6) + ' Mn' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' Bin' : String(Math.round(n)));
export const pct = (n, d = 1) => '%' + dec(n, d);
/** Büyük sayıyı ve birimini ayırır: "446,2 Bin Ton" → ["446,2", "Bin Ton"] */
export const splitUnit = (s) => { const i = s.search(/\s/); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
