export const fold = (s) => String(s ?? '').replace(/[İIı]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const words = (q) => fold(q).split(/\s+/).filter(Boolean);
export const hasWords = (text, list) => { if (!list.length) return true; const t = fold(text); return list.every((w) => t.includes(w)); };
