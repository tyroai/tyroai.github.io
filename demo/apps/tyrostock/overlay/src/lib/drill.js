// Derine inme: hangi sayfadan basılırsa basılsın ayrıntı aynı çekmecede açılır (`components/Drill.jsx`). Üst üste açılanlar geri düğmesiyle döner.
// drill({ type: 'product', name }) · { type: 'facility', id, where } · { type: 'group', k, name, where } · { type: 'bucket', k, by: 'v' } · { type: 'band' | 'kind', k } · { type: 'old', from: 180 | 365 } · { type: 'lots' } · { type: 'melt' }
import { useSyncExternalStore } from 'react';

let stack = [];
const subs = new Set(), put = (next) => { stack = next; subs.forEach((f) => f()); };
export const drill = (x) => put([...stack, x]);
export const drillBack = () => put(stack.slice(0, -1));
export const drillClose = () => stack.length && put([]);
export const useDrill = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => stack);
window.addEventListener('popstate', drillClose);

/** Sayfaya git: App.jsx'teki `useRoute` adresi dinler, adresler aynı kalır (`?sayfa=breakdown&bolum=fac`) */
export function goTo(id, section = '') {
  const q = new URLSearchParams(); if (id !== 'home') q.set('sayfa', id); if (section) q.set('bolum', section);
  const url = window.location.pathname + (q.size ? `?${q}` : '');
  if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
/** Adresteki bölüm, listede varsa; rapor o kırılımla açılır */
export const sectionOf = (ids, fallback) => { const at = new URLSearchParams(window.location.search).get('bolum'); return ids.includes(at) ? at : fallback; };

/** Kırılım Raporu'nun başlığı → süzgecin adı */
const FIELD = { grp: 'grp', mtra: 'mtrader', tra: 'trader', comp: 'comp', l2: 'l2', l3: 'l3', origin: 'mense' };
export const drillTab = (tab, name) => drill(tab === 'prod' ? { type: 'product', name } : tab === 'fac' ? { type: 'facility', name } : { type: 'group', k: FIELD[tab], name });
