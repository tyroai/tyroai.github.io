import { STOCK_CODE } from '../demoSets';
import { fN } from './format';
import { gGrp } from './stock';
import { fold, hasWords, words } from './text';

const NAME_COLS = [1, 3, 4, 10, 12, 15, 17, 19, 21, 23, 34, 35, 36, 37];
const CODE_COLS = [0, 2, 5, 9, 11, 13, 33], CODE_MIN = 3;

export const traderLabel = (code, name) => { const c = String(code || '').trim(), n = String(name || '').trim(); if (!c && !n) return ''; return n || c; };

export const FILTERS = [
  { k: 'grp', l: 'Şirket grubu', get: (r) => gGrp(r[0]) },
  { k: 'comp', l: 'Şirket', get: (r) => String(r[1] || r[0] || '').trim() },
  { k: 'mtrader', l: 'Kategori müdürü', get: (r) => traderLabel(r[35], r[37]) },
  { k: 'trader', l: 'Ürün sorumlusu', get: (r) => traderLabel(r[34], r[36]) },
  { k: 'tesis', l: 'Tesis', get: (r) => String(r[10] || '').trim() },
  { k: 'urun', l: 'Ürün', get: (r) => String(r[3] || '').trim() },
  { k: 'l2', l: 'Seviye 2', get: (r) => String(r[17] || '').trim() },
  { k: 'l3', l: 'Seviye 3', get: (r) => String(r[19] || '').trim() },
  { k: 'mense', l: 'Menşe', get: (r) => String(r[4] || '').trim() },
];
export const FILTER_INIT = Object.fromEntries(['grp', 'comp', 'urun', 'mense', 'tesis', 'l2', 'l3', 'mtrader', 'trader'].map((k) => [k, '']));
const GET = Object.fromEntries(FILTERS.map((f) => [f.k, f.get]));

export const matchFilter = (r, f) => { for (const k in f) if (f[k] && GET[k] && GET[k](r) !== f[k].trim()) return false; return true; };
export function facetsOf(rows, filter) {
  const set = FILTERS.filter((f) => filter[f.k]), out = Object.fromEntries(FILTERS.map((f) => [f.k, new Set()]));
  rows.forEach((r) => {
    let miss = null, n = 0;
    for (const f of set) if (f.get(r) !== filter[f.k].trim()) { miss = f; n += 1; if (n > 1) return; }
    if (miss) out[miss.k].add(miss.get(r)); else FILTERS.forEach((f) => out[f.k].add(f.get(r)));
  });
  return Object.fromEntries(FILTERS.map((f) => [f.k, [...out[f.k]].filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr'))]));
}

const cache = new WeakMap();
const indexOf = (r) => { let x = cache.get(r); if (!x) { const j = (cols) => fold(cols.map((i) => r[i]).join('\n')); x = { names: `${j(NAME_COLS)}\n${fold(gGrp(r[0]))}`, codes: j(CODE_COLS) }; cache.set(r, x); } return x; };
const hit = (r, w) => { const x = indexOf(r); return x.names.includes(w) || (w.length >= CODE_MIN && x.codes.includes(w)); };
export function searchRows(rows, query) { const list = words(query); return list.length ? rows.filter((r) => list.every((w) => hit(r, w))) : rows; }
const cellsOf = (r) => { const x = indexOf(r); x.cells ??= fold(r.map((v) => (typeof v === 'number' ? `${fN(v)}\n${v}\n${Math.round(v)}` : v)).join('\n')); return x.cells; };
export function searchCells(rows, query) { const list = words(query); return list.length ? rows.filter((r) => list.every((w) => hit(r, w) || (w.length >= CODE_MIN && cellsOf(r).includes(w)))) : rows; }

export const calcFilter = (rows, incTransit, incFark) => rows.filter((r) => {
  if (!STOCK_CODE.test(String(r[2] || ''))) return false;
  const wh = fold(r[12]);
  return (incTransit || !wh.includes('transit')) && (incFark || !wh.includes('fark'));
});

const SUGGEST = [['mtrader', 'Kategori müdürü'], ['trader', 'Ürün sorumlusu'], ['grp', 'Şirket grubu'], ['comp', 'Şirket'], ['urun', 'Ürün'], ['tesis', 'Tesis'], ['l2', 'Seviye 2'], ['l3', 'Seviye 3'], ['mense', 'Menşe']];
export function suggest(options, query) {
  const list = words(query);
  if (!list.length) return [];
  return SUGGEST.map(([k, l]) => ({ k, l, matches: (options[k] || []).filter((v) => hasWords(v, list)).slice(0, 5) })).filter((c) => c.matches.length);
}
