import { useSyncExternalStore } from 'react';
import { DEFAULT_PALETTE, PALETTES, paletteOf } from '../data/palettes';

// KULLANICI TERCİHLERİ (yalnız bu tarayıcıda) ve renk temasının belgeye uygulanması.
const KEY = 'tyrostock.prefs.v1';
const DEFAULTS = { accent: DEFAULT_PALETTE, sidebarHidden: false, pageSize: 100, columns: {} };   // columns: {tablo: [kolon sırası]}
export const PAGE_SIZES = [25, 50, 100, 250, 500];

const read = () => {
  try {
    const p = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    if (!PALETTES.some((x) => x.id === p.accent)) p.accent = DEFAULT_PALETTE;
    if (!PAGE_SIZES.includes(p.pageSize)) p.pageSize = DEFAULTS.pageSize;
    if (!p.columns || typeof p.columns !== 'object' || Array.isArray(p.columns)) p.columns = {};
    return p;
  } catch { return { ...DEFAULTS }; }
};
let state = read();
let pinned = false;   // giriş ekranı kişinin temasını değil her zaman Aurora'yı giyer (ailedeki ortak kural)
const subs = new Set();

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
// Logodaki "stock" yazısı temanın geçişini giyer; beyazda okunmayacak kadar açık tonlar temanın kendi içinde koyulaşır (orta ton → koyu ton, uçlar → orta ton)
const light = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const readable = (h, toward) => {
  const a = rgb(h).split(' ').map(Number), d = Array.isArray(toward) ? toward : rgb(toward).split(' ').map(Number); let c = a;
  for (let t = 0.05; 1.05 / (light(c) + 0.05) < 2.9 && t <= 1; t += 0.05) c = a.map((v, i) => Math.round(v + (d[i] - v) * t));
  return c;
};
function applyPalette(id) {
  const p = paletteOf(id), root = document.documentElement, accent = p.accent || p.ink, mid = readable(p.via, p.deep), css = (c) => `rgb(${c.join(' ')})`;
  root.dataset.palette = p.id;
  const set = {
    '--tc-accent': accent, '--tc-accent-rgb': rgb(accent), '--tc-accent-ink': p.ink, '--tc-accent-btn': p.btn || p.ink, '--tc-chart': p.chart, '--tc-deep': p.deep,
    '--ts-from': p.from, '--ts-via': p.via, '--ts-to': p.to,
    '--tc-create': p.create || `linear-gradient(180deg, rgb(255 255 255 / 0.22) 0%, rgb(255 255 255 / 0.04) 46%, transparent 52%), linear-gradient(90deg, ${p.from}, ${p.via}, ${p.to})`,
    '--tc-text-grad': p.text || `linear-gradient(95deg, ${p.deep}, ${p.ink})`,
    '--logo-w1': css(readable(p.from, mid)), '--logo-w2': css(mid), '--logo-w3': css(readable(p.to, mid)),
    '--logo-tone': p.logo[0], '--logo-deep': p.logo[1], '--logo-curve': p.logo[2],
  };
  for (const [k, v] of Object.entries(set)) root.style.setProperty(k, v);
}
const apply = () => applyPalette(pinned ? DEFAULT_PALETTE : state.accent);
apply();

export const getPrefs = () => state;
export function setPrefs(patch) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* depolama kapalı */ }
  apply(); subs.forEach((f) => f());
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const usePrefs = () => useSyncExternalStore(subscribe, getPrefs);
/** Giriş ekranında renk temasını sabitler */
export function pinPalette(on) { if (on === pinned) return; pinned = on; apply(); }
