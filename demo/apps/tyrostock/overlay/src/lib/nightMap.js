// Koyu harita altlığı: kara kartın, deniz masanın tonunda; sınır ve yollar karadan yalnız bir tık açık.
// Renkler stil çizilmeden değişir (`setStyle › transformStyle`), harita bir an bile başka renkte görünmez.
export const NIGHT = { land: '#1a1a21', sea: '#0c0f13', line: '#363641', road: '#24242c' };

const toneOf = (l) => {
  if (l.type === 'background' || (l.type === 'fill' && /^(land|park)/.test(l.id))) return NIGHT.land;
  if (l.id === 'water' || l.id === 'waterway') return NIGHT.sea;
  if (l.type === 'line') return /^boundary/.test(l.id) ? NIGHT.line : NIGHT.road;
  return null;
};
export const nightMap = (style) => ({
  ...style,
  layers: style.layers.map((l) => { const tone = toneOf(l); return tone ? { ...l, paint: { ...l.paint, [`${l.type}-color`]: tone } } : l; }),
});
