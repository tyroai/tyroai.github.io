import { useEffect, useMemo, useRef } from 'react';
import { moveTo, orderOf } from './columns';
import { getPrefs, setPrefs, usePrefs } from './prefs';

// KOLON TAŞIMA: başlık fareyle sürüklenir ya da odaktayken Shift + sağ/sol okla taşınır. Sıra tablo başına bu tarayıcıda saklanır.
//   <tr {...cols.row}><SortTh {...cols.th(k)} … /></tr>; sürüklerken tablo yeniden çizilmez, yalnız çizgi ve etiket gezer.
const START = 6, EDGE = 56, SPEED = 18;

export function useColumns(id, keys) {
  const saved = usePrefs().columns[id], order = useMemo(() => orderOf(keys, saved), [keys, saved]);
  const now = useRef(null), stop = useRef(null), quiet = useRef(false);
  now.current = { id, keys, order };
  useEffect(() => () => stop.current?.(), []);
  const actions = useMemo(() => {
    const save = (next) => { const { id: t, keys: base } = now.current, columns = { ...getPrefs().columns }; if (next.every((k, i) => k === base[i])) delete columns[t]; else columns[t] = next; setPrefs({ columns }); };
    const onPointerDown = (e) => {
      const th = e.target.closest('th[data-col]'), wrap = th?.closest('.sx-tablewrap');
      if (!wrap || e.button || e.pointerType === 'touch') return;
      stop.current?.();
      const k = th.dataset.col, row = e.currentTarget, from = e.clientX, ac = new AbortController(), on = { signal: ac.signal };
      let x = from, y = e.clientY, at = -1, line = null, tag = null, frame = 0;
      const end = () => { ac.abort(); cancelAnimationFrame(frame); line?.remove(); tag?.remove(); th.removeAttribute('data-drag'); document.documentElement.classList.remove('cx-on'); stop.current = null; };
      const draw = () => {
        const box = wrap.getBoundingClientRect(), all = [...row.children], heads = all.filter((h) => h.dataset.col), rects = heads.map((h) => h.getBoundingClientRect());
        // Solda sabit duran kolonlar ötekilerin üstünü örter; kaydırma ve çizgi onların sağından başlar
        const left = all.reduce((m, h) => { const s = getComputedStyle(h); return s.position === 'sticky' && s.left !== 'auto' ? Math.max(m, h.getBoundingClientRect().right) : m; }, box.left);
        if (x > box.right - EDGE) wrap.scrollLeft += SPEED; else if (x < left + EDGE && x > box.left - EDGE) wrap.scrollLeft -= SPEED;
        at = rects.findIndex((r) => x < r.left + r.width / 2 && r.right > 0); if (at < 0) at = heads.length;
        const edge = at < heads.length ? rects[at].left : rects[at - 1].right, spot = Math.max(at === 0 ? box.left : Math.min(left, box.right), Math.min(edge, box.right - 2));
        line.style.cssText = `left:${spot - 1}px;top:${box.top}px;height:${wrap.clientHeight}px`; tag.style.cssText = `left:${x + 12}px;top:${y + 14}px`;
        frame = requestAnimationFrame(draw);
      };
      window.addEventListener('pointermove', (m) => {
        x = m.clientX; y = m.clientY;
        if (line || Math.abs(x - from) < START) return;
        line = document.createElement('div'); line.className = 'cx-line'; tag = document.createElement('div'); tag.className = 'cx-tag'; tag.textContent = th.textContent; document.body.append(line, tag);
        th.dataset.drag = ''; document.documentElement.classList.add('cx-on'); draw();
      }, on);
      window.addEventListener('pointerup', () => { const go = Boolean(line), to = at; end(); if (!go) return; quiet.current = true; setTimeout(() => { quiet.current = false; }); save(moveTo(now.current.order, k, to)); }, on);
      ['pointercancel', 'blur'].forEach((t) => window.addEventListener(t, end, on));
      window.addEventListener('keydown', (q) => { if (q.key === 'Escape' && line) { q.preventDefault(); q.stopPropagation(); end(); } }, { ...on, capture: true });
      stop.current = end;
    };
    // Sürükleme bitince gelen tıklama sıralamayı değiştirmesin
    const onClickCapture = (e) => { if (quiet.current) { e.preventDefault(); e.stopPropagation(); } };
    const onKeyDown = (e) => {
      const k = e.target.closest('th[data-col]')?.dataset.col, step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!k || !step || !e.shiftKey) return;
      e.preventDefault();
      const row = e.currentTarget, i = now.current.order.indexOf(k), inner = e.target.tagName === 'BUTTON'; save(moveTo(now.current.order, k, step < 0 ? i - 1 : i + 2));
      requestAnimationFrame(() => { const th = [...row.children].find((h) => h.dataset.col === k); (inner ? th?.querySelector('button') : th)?.focus(); th?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    };
    return { row: { onPointerDown, onClickCapture, onKeyDown }, th: (k) => ({ 'data-col': k, 'aria-keyshortcuts': 'Shift+ArrowLeft Shift+ArrowRight' }), reset: () => save(now.current.keys) };
  }, []);
  return { ...actions, order, moved: order !== keys };
}
