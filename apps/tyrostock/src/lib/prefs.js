import { useSyncExternalStore } from 'react';
import { DEFAULT_PALETTE, PALETTES, paletteOf } from '../data/palettes';
import { isDark, onTheme } from './theme';
import { rgbOf, tones } from './tones';

const KEY = 'tyrostock.prefs.v2', OLD = 'tyrostock.prefs.v1';
const DEFAULTS = { accent: DEFAULT_PALETTE, sidebarHidden: false, pageSize: 100, columns: {} };
export const PAGE_SIZES = [25, 50, 100, 250, 500];

const read = () => {
  try {
    const { accent, ...old } = JSON.parse(localStorage.getItem(OLD) || '{}');
    const p = { ...DEFAULTS, ...old, ...(accent && accent !== 'aurora' && { accent }), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    if (!PALETTES.some((x) => x.id === p.accent)) p.accent = DEFAULT_PALETTE;
    if (!PAGE_SIZES.includes(p.pageSize)) p.pageSize = DEFAULTS.pageSize;
    if (!p.columns || typeof p.columns !== 'object' || Array.isArray(p.columns)) p.columns = {};
    return p;
  } catch { return { ...DEFAULTS }; }
};
let state = read();
let pinned = false;
const subs = new Set();

function applyPalette(id) {
  const p = paletteOf(id), root = document.documentElement, t = tones(p, isDark());
  root.dataset.palette = p.id;
  const set = {
    '--tc-accent': t.accent, '--tc-accent-rgb': rgbOf(t.accent), '--tc-accent-ink': t.ink, '--tc-accent-btn': t.btn, '--tc-chart': t.chart, '--tc-deep': t.deep, '--tc-glow': t.glow,
    '--ts-from': p.from, '--ts-via': p.via, '--ts-to': p.to, '--logo-w1': t.word,
  };
  for (const [k, v] of Object.entries(set)) root.style.setProperty(k, v);
}
const apply = () => applyPalette(pinned ? DEFAULT_PALETTE : state.accent);
apply();
onTheme(apply);

export const getPrefs = () => state;
export function setPrefs(patch) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {   }
  apply(); subs.forEach((f) => f());
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const usePrefs = () => useSyncExternalStore(subscribe, getPrefs);
export function pinPalette(on) { if (on === pinned) return; pinned = on; apply(); }
