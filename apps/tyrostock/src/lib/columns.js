
export function orderOf(keys, saved) {
  if (!Array.isArray(saved)) return keys;
  const out = [...new Set(saved)].filter((k) => keys.includes(k));
  keys.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(keys[i - 1]) + 1 : 0, 0, k); });
  return out.every((k, i) => k === keys[i]) ? keys : out;
}

export function moveTo(order, k, at) {
  const from = order.indexOf(k); if (from < 0) return order;
  const to = Math.max(0, Math.min(order.length - 1, at > from ? at - 1 : at)); if (to === from) return order;
  const out = order.filter((x) => x !== k); out.splice(to, 0, k); return out;
}
