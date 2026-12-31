import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtTon, pct } from '../lib/format';
import { densityOf, squarify } from '../lib/status';
import { ton } from './StatusBits';

// ÜRÜN HARİTASI: iç içe alanlar (kategori → ürün). Alan miktar, renk stok yoğunluğu (`whole`: payın hesaplandığı toplam). Küçük ürünler "Diğer" alanında toplanır.
export function TreeMap({ groups, whole, selected, onPick, onGroup }) {
  const box = useRef(null), [size, setSize] = useState([0, 0]);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setSize([Math.floor(e.contentRect.width), Math.floor(e.contentRect.height)])); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const [W, H] = size, total = groups.reduce((s, g) => s + g.q, 0);
  const cells = useMemo(() => {
    if (!W || !H) return [];
    const top = groups.filter((g) => g.q / total >= 0.012), rest = groups.filter((g) => g.q / total < 0.012);
    const shown = rest.length ? [...top, { n: 'Diğer', q: rest.reduce((s, g) => s + g.q, 0), items: rest.flatMap((g) => g.items).sort((a, b) => b.q - a.q), mixed: true }] : top;
    return squarify(shown.map((g) => g.q), 0, 0, W, H).map((b, i) => {
      const g = shown[i], head = b.h > 44 && b.w > 60 ? 20 : 0, iw = b.w - 3, ih = b.h - 3 - head, min = (g.q * 260) / Math.max(1, iw * ih);   // 260 px²'den küçük ürün ayrı çizilmez
      let list = g.items.filter((x) => x.q >= min); const small = g.items.slice(list.length);
      if (small.length) { const q = small.reduce((s, x) => s + x.q, 0); list = [...list, { k: null, n: small.length === g.items.length ? `${small.length} ürün` : `${small.length} ürün daha`, q }].sort((a, c) => c.q - a.q); }
      return { g, b, head, list, at: squarify(list.map((x) => x.q), 0, head, iw, ih) };
    });
  }, [groups, W, H, total]);
  return (
    <div className="st-tree" ref={box} role="group" aria-label="Ürün haritası">
      {cells.map(({ g, b, head, list, at }) => (
        <div key={g.n} className="st-tree-g" style={{ left: b.x, top: b.y, width: b.w - 3, height: b.h - 3 }}>
          {head > 0 && (g.mixed ? <span className="st-tree-h">{g.n}</span> : <button type="button" className="st-tree-h" onClick={() => onGroup(g.n)} title={`${g.n}: ${fmtTon(g.q)}`}>{g.n}<small>{pct((g.q / total) * 100)}</small></button>)}
          {list.map((x, i) => {
            const r = at[i], tone = densityOf(x.k ? x.q : 0, whole), w = r.w - 2, h = r.h - 2, label = w > 54 && h > 20, tip = `${x.n}\n${ton(x.q)} · ${pct((x.q / total) * 100)}`, style = { left: r.x, top: r.y, width: Math.max(0, w), height: Math.max(0, h), background: tone.c, color: tone.ink };
            const text = label && <><b>{x.n}</b>{h > 38 && <span>{ton(x.q)}</span>}{h > 56 && w > 80 && <small>{pct((x.q / total) * 100)}</small>}</>;
            return x.k ? <button key={x.k} type="button" className="st-cell" data-label={label ? '' : undefined} style={style} data-tip={tip} aria-label={tip.replace('\n', ': ')} aria-pressed={selected === x.k} onClick={() => onPick(x.k)}>{text}</button> : <div key="more" className="st-cell" data-label={label ? '' : undefined} style={style} data-tip={tip}>{text}</div>;
          })}
        </div>
      ))}
    </div>
  );
}
