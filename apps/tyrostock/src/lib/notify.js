import { useSyncExternalStore } from 'react';

let list = [], seq = 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
export const dismiss = (id) => { list = list.filter((n) => n.id !== id); emit(); };
export function notify(tone, text) {
  const id = ++seq;
  list = [...list.slice(-2), { id, tone, text }]; emit();
  setTimeout(() => dismiss(id), tone === 'ok' ? 4500 : 9000);
}
export const useNotices = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => list);
