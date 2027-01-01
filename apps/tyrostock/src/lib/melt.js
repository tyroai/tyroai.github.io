// Eritme listesi: bir yılı aşan, satışla ya da kampanyayla eritilecek ürünler. Yalnız ad tutulur, miktar ve değer her zaman güncel stoktan okunur.
import { useSyncExternalStore } from 'react';
import { setKey } from '../demoSets';
import { groupRows } from './analysis';

const KEY = setKey('tyrostock.v12.eritme'), subs = new Set();
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
let list = read();
const put = (next) => { list = next; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* özel pencere */ } subs.forEach((f) => f()); };
export const useMelt = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => list);

/** Ekle ve çıkar geri alma işlevini döner */
export function addMelt(names) { const fresh = names.filter((n) => !list.includes(n)); put([...list, ...fresh]); return () => put(list.filter((n) => !fresh.includes(n))); }
export function dropMelt(names) { const was = list; put(list.filter((n) => !names.includes(n))); return () => put([...was, ...list.filter((n) => !was.includes(n))]); }

/** 365 günü aşan stok, ürüne göre; en değerlisi başta */
const cache = new WeakMap();
export function oldProducts(rows) { let x = cache.get(rows); if (!x) cache.set(rows, (x = groupRows(rows.filter((r) => r[27] > 365), (r) => r[3]).sort((a, b) => b.v - a.v))); return x; }
