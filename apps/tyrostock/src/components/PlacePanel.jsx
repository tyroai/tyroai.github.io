import { useEffect, useMemo, useRef, useState } from 'react';
import { BK, FACILITY_TYPES, bucketOf } from '../lib/aging';
import { fN, fmt, fmtTon, pct } from '../lib/format';
import { Age, AgingBar, IconBtn, Meter, Seg } from './ui';
import { OFF_MAP } from './StockMap';

// HARİTA YANI: ülke / şehir sıralaması → tesis ya da depo → Seviye 2 → ürün. Bütün basamaklar ekrandaki filtreyle aynı satırları kullanır.
const group = (rows, get) => {
  const m = new Map();
  rows.forEach((r) => { const n = get(r) || 'Diğer', o = m.get(n) || { n, q: 0, v: 0, d: 0 }; o.q += r[8]; o.v += r[8] * r[25]; o.d += r[8] * r[27]; m.set(n, o); });
  return [...m.values()].map((x) => ({ ...x, a: x.q > 0 ? Math.round(x.d / x.q) : 0 })).sort((a, b) => b.q - a.q);
};

function Row({ x, max, sub, dot, onClick }) {
  const body = <><span className="pp-name">{dot && <i style={{ background: dot }} />}<b title={x.n}>{x.n}</b><em>{fmtTon(x.q)}</em></span><span className="pp-sub"><Meter v={x.q} max={max} /><Age d={x.a} />{sub && <small>{sub}</small>}</span></>;
  return <li>{onClick ? <button type="button" onClick={onClick}>{body}</button> : <div>{body}</div>}</li>;
}

export function PlacePanel({ mode, places, data, rows, selected, onSelect }) {
  const [tab, setTab] = useState('f'), [unit, setUnit] = useState(null), [l2, setL2] = useState(null), body = useRef(null);
  useEffect(() => { setUnit(null); setL2(null); setTab('f'); }, [selected, mode]);
  useEffect(() => { body.current?.scrollTo({ top: 0 }); }, [selected, unit, l2, mode]);
  const place = places.find((p) => p.n === selected);
  const inPlace = useMemo(() => { if (!place) return []; const ids = new Set(place.fcs); return rows.filter((r) => ids.has(r[9])); }, [place, rows]);
  const facs = useMemo(() => (place ? data.f.filter((f) => place.fcs.includes(f.id)).sort((a, b) => b.q - a.q) : []), [place, data]);
  const whs = useMemo(() => (place ? data.w.filter((w) => place.fcs.includes(w.fc)).sort((a, b) => b.q - a.q) : []), [place, data]);
  const inUnit = useMemo(() => (unit ? inPlace.filter((r) => r[9] === unit.fc && (!unit.wh || r[11] === unit.wh)) : []), [unit, inPlace]);
  const l2s = useMemo(() => (unit ? group(inUnit, (r) => r[17]) : []), [unit, inUnit]);
  const prods = useMemo(() => (l2 ? group(inUnit.filter((r) => (r[17] || 'Diğer') === l2), (r) => r[3]) : []), [l2, inUnit]);
  const ag = useMemo(() => { const o = Object.fromEntries(BK.map((b) => [b.k, 0])); inPlace.forEach((r) => { o[bucketOf(r[27])] += r[8]; }); return o; }, [inPlace]);

  if (!place) {
    const list = [...places].sort((a, b) => b.q - a.q), max = list[0]?.q || 1, total = list.reduce((s, p) => s + p.q, 0) || 1;
    return (
      <div className="pp">
        <header className="pp-head"><div><h3>{mode === 'world' ? 'Ülkeler' : 'Şehirler'}</h3><p>{list.length} yer, miktara göre</p></div></header>
        <ul className="pp-list" ref={body}>{list.map((p) => <Row key={p.n} x={p} max={max} sub={OFF_MAP.has(p.n) ? 'haritada yeri yok' : pct((p.q / total) * 100)} onClick={() => onSelect(p.n)} />)}</ul>
      </div>
    );
  }
  const back = l2 ? () => setL2(null) : unit ? () => setUnit(null) : () => onSelect(null);
  const title = l2 || (unit ? unit.n : place.n);
  const crumb = l2 ? `${place.n} › ${unit.n}` : unit ? `${place.n} · Seviye 2` : `${place.fc} tesis, ${place.wc} depo`;
  const list = l2 ? prods : unit ? l2s : tab === 'f' ? facs : whs, max = list[0]?.q || 1;
  const facName = Object.fromEntries(facs.map((f) => [f.id, f.n]));
  return (
    <div className="pp">
      <header className="pp-head"><IconBtn icon="left" label="Geri" onClick={back} /><div><h3 title={title}>{title}</h3><p title={crumb}>{crumb}</p></div></header>
      {!unit && (
        <div className="pp-sum">
          <dl><div><dt>Miktar</dt><dd>{fmtTon(place.q)}</dd></div><div><dt>Değer</dt><dd>${fmt(place.v)}</dd></div><div><dt>Ort. yaş</dt><dd>{fN(place.a)} gün</dd></div><div><dt>Ürün</dt><dd>{fN(new Set(inPlace.map((r) => r[3])).size)}</dd></div></dl>
          <AgingBar ag={ag} />
          <Seg label="Liste" value={tab} onChange={setTab} options={[['f', `Tesisler ${facs.length}`], ['w', `Depolar ${whs.length}`]]} />
        </div>
      )}
      <ul className="pp-list" ref={body}>
        {l2 ? list.map((x) => <Row key={x.n} x={x} max={max} sub={`$${fmt(x.v)}`} />)
          : unit ? list.map((x) => <Row key={x.n} x={x} max={max} sub={`$${fmt(x.v)}`} onClick={() => setL2(x.n)} />)
            : tab === 'f' ? list.map((x) => <Row key={x.id} x={x} max={max} dot={FACILITY_TYPES[x.type].color} sub={`${FACILITY_TYPES[x.type].label}, ${x.wc} depo`} onClick={() => setUnit({ n: x.n || x.id, fc: x.id })} />)
              : list.map((x) => <Row key={`${x.fc}|${x.id}`} x={{ ...x, n: x.n || x.id }} max={max} sub={facName[x.fc]} onClick={() => setUnit({ n: x.n || x.id, fc: x.fc, wh: x.id })} />)}
      </ul>
    </div>
  );
}
