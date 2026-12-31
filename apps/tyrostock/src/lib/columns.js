// KOLON SIRASI: kaydedilen sıra ile tablonun bugünkü kolonlarını birleştirir. Yalnız hesap; sürükleme useColumns.js'te.

/** Kaydedilen sıra + sonradan eklenen kolonlar (varsayılan sırada kendinden önceki kolonun yanına girer); kaldırılan kolon düşer */
export function orderOf(keys, saved) {
  if (!Array.isArray(saved)) return keys;
  const out = [...new Set(saved)].filter((k) => keys.includes(k));
  keys.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(keys[i - 1]) + 1 : 0, 0, k); });
  return out.every((k, i) => k === keys[i]) ? keys : out;
}

/** `k` kolonunu, listedeki `at` boşluğuna koyar (0: en başa, uzunluk: en sona) */
export function moveTo(order, k, at) {
  const from = order.indexOf(k); if (from < 0) return order;
  const to = Math.max(0, Math.min(order.length - 1, at > from ? at - 1 : at)); if (to === from) return order;
  const out = order.filter((x) => x !== k); out.splice(to, 0, k); return out;
}
