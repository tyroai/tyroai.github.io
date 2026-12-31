// Yaş dilimleri ve risk bantları. Renkler temayla değişmez: yeşil yeni, bordo kritik (renk körlüğüne göre sınandı).
export const BK = [
  { k: '0-30', c: '#0a6e78' }, { k: '31-60', c: '#35a596' }, { k: '61-90', c: '#93d1bd' }, { k: '91-120', c: '#f5bd3a' },
  { k: '121-180', c: '#ea7f2e' }, { k: '181-365', c: '#cf3a3a' }, { k: '365+', c: '#7c1530' },
];
export const bucketOf = (d) => (d <= 30 ? '0-30' : d <= 60 ? '31-60' : d <= 90 ? '61-90' : d <= 120 ? '91-120' : d <= 180 ? '121-180' : d <= 365 ? '181-365' : '365+');
export const bucketColor = (k) => BK.find((b) => b.k === k)?.c || '#a1a1aa';

/** Risk bantları: tesisin ağırlıklı ortalama yaşına göre */
export const BANDS = [
  { k: 'fresh', l: 'Taze', r: '0-60 gün', min: 0, max: 60, c: '#16907f', ink: '#0b6b5d' },
  { k: 'normal', l: 'Normal', r: '60-180 gün', min: 60, max: 180, c: '#e3b021', ink: '#7d5a00' },
  { k: 'risky', l: 'Riskli', r: '180-365 gün', min: 180, max: 365, c: '#dd6122', ink: '#a33f0c' },
  { k: 'critical', l: 'Kritik', r: '365+ gün', min: 365, max: Infinity, c: '#a81e38', ink: '#981a32' },
];
export const bandOf = (d) => BANDS.find((b) => d >= b.min && d < b.max) || BANDS[0];

/** Tesis türleri */
export const FACILITY_TYPES = {
  own: { label: 'Öz Tesis', color: '#2f62d9' },
  fason: { label: 'Fason', color: '#c2498f' },
  dis: { label: 'Dış Tesis', color: '#7a4fd0' },
  disticaret: { label: 'Dış Ticaret', color: '#3aa0c9' },
};
