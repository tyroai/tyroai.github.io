// Koyu tema: seçim bütün tyro uygulamalarında ortaktır (`tyro-theme`). İlk boyamayı sayfanın başındaki satır yapar
// (vite.config.mjs), buradan değişir; başka sekmede ya da uygulamada değişen seçim de yerinde işlenir.
import { useSyncExternalStore } from 'react';

const KEY = 'tyro-theme', root = document.documentElement, subs = new Set();
const saved = () => { try { return (localStorage.getItem(KEY) ?? localStorage.getItem('tyro-theme-v1')) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };

export const getTheme = () => (root.dataset.tyTheme === 'dark' ? 'dark' : 'light');
export const isDark = () => getTheme() === 'dark';
export const onTheme = (f) => { subs.add(f); return () => subs.delete(f); };
export const useTheme = () => useSyncExternalStore(onTheme, getTheme);

function paint(theme) {
  root.dataset.tyTheme = theme;
  root.classList.toggle('dark', theme === 'dark'); // kitin parçaları (veri seti seçici) koyu renklerini buradan bulur
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#08080b' : '#f4f4f6');
  subs.forEach((f) => f());
}
export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme); } catch { /* yazılamazsa bu sekmede geçerli */ }
  paint(theme);
}
const follow = () => { if (saved() !== getTheme()) paint(saved()); };

paint(saved());
window.addEventListener('storage', (e) => { if (!e.key || e.key === KEY) follow(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) follow(); });

/** `var(--ad, #renk)` yazısını o anki temanın rengine çözer: harita değişken okuyamaz. */
export const solid = (c) => { const m = /^var\((--[\w-]+)\s*,\s*([^)]+)\)$/.exec(c); return m ? getComputedStyle(root).getPropertyValue(m[1]).trim() || m[2].trim() : c; };
