import { useMemo, useState } from 'react';
import { groupRows, insightsOf } from '../lib/analysis';
import { BK, FACILITY_TYPES } from '../lib/aging';
import { fN, fmt, fmtTon, pct } from '../lib/format';
import { useStock } from '../lib/store';
import { Icon } from '../components/Icons';
import { Age, AgingBar, Card, Drawer, Meter } from '../components/ui';
import { FacilityPanel, Facts, Line, ProductPanel } from './Risk';

const byVal = (a, b) => b.v - a.v;
function GroupPanel({ title, sub, rows, onClose, onFac }) {
  const g = useMemo(() => groupRows(rows, () => 'x')[0], [rows]), facs = useMemo(() => { const names = Object.fromEntries(rows.map((r) => [r[9], r[10] || r[9]])); return groupRows(rows, (r) => r[9]).map((f) => ({ ...f, id: f.n, n: names[f.n] || f.n, wc: new Set(rows.filter((r) => r[9] === f.n).map((r) => r[11])).size })).sort(byVal); }, [rows]);
  return (
    <Drawer title={title} sub={sub} onClose={onClose}>
      <Facts items={[['Miktar', fmtTon(g.q)], ['Değer', '$' + fmt(g.v)], ['Ort. yaş', `${fN(g.a)} gün`], ['Ürün', fN(g.pc)]]} />
      <AgingBar ag={g.ag} total={g.q} />
      <h3 className="sx-sub">Tesisler ({facs.length})</h3>
      <ul className="sx-lines">{facs.map((f) => <Line key={f.id} x={f} sub={`$${fmt(f.v)}`} onClick={() => onFac(f)} />)}</ul>
    </Drawer>
  );
}

// AI | İÇGÖRÜLER: bulgular ve öneriler (kurala dayalı) · eski stok · şirket × yaş · tesis ve ürün portföyü
export function Insights() {
  const { gRows, D } = useStock();
  const I = useMemo(() => insightsOf(gRows, D), [gRows, D]);
  const [open, setOpen] = useState(null), [back, setBack] = useState(null);
  const show = (x, from = null) => { setBack(from); setOpen(x); }, close = () => { setOpen(null); setBack(null); }, goBack = back ? () => { setOpen(back); setBack(null); } : undefined;
  const heat = I.comps.slice(0, 10), maxCell = Math.max(...heat.flatMap((c) => Object.values(c.ag)), 1), maxF = I.facs[0]?.v || 1, maxL = I.l2s[0]?.v || 1;
  return (
    <>
      <div className="cd-grid" data-wide="">
        <Card title="Öne çıkanlar" info="Bulgular, filtredeki verinin sabit kurallarla taranmasıyla çıkar.">
          <ul className="in-list">{I.findings.map((f) => <li key={f.t} data-tone={f.tone}><span className="in-ico"><Icon name={f.icon} size={18} /></span><div><b>{f.t}</b><p>{f.d}</p></div></li>)}</ul>
        </Card>
        <Card title="Önerilen adımlar" note={`${I.actions.length} öneri`}>
          <ol className="in-steps">{I.actions.map((a) => <li key={a.t}><span className="in-pri" data-pri={a.pri}>{a.pri}</span><div><b>{a.t}</b><p>{a.d}</p></div></li>)}</ol>
        </Card>
      </div>
      <section className="cd-sum cd-strip" aria-label="Eski stok">
        <dl>
          <div data-act=""><dt><i style={{ background: '#7c1530' }} />365 günden eski</dt><dd><button type="button" disabled={!I.critQty} onClick={() => show({ type: 'critical' })}><b>{fmtTon(I.critQty)}</b></button><small>${fmt(I.critVal)}, stoğun {pct(I.critPct)} kadarı</small></dd></div>
          <div><dt><i style={{ background: '#cf3a3a' }} />180 günden eski</dt><dd><b>{fmtTon(I.qty180)}</b><small>stoğun {pct(I.pct180)} kadarı</small></dd></div>
          {I.types.map((t) => <div key={t.k}><dt><i style={{ background: t.c }} />{t.l}</dt><dd><b>{fN(t.count)} tesis</b><small>{fmtTon(t.q)}, ort. {t.a} gün</small></dd></div>)}
        </dl>
      </section>
      <Card flush title="Şirketlerin stok yaşı" info="Koyu hücre, o yaş aralığında daha çok stok demektir. Bütün hücreler aynı ölçeği kullanır." note={`değere göre ilk ${heat.length} şirket`}>
        <div className="sx-tablewrap"><table className="cd-table in-heat"><thead><tr><th>Şirket</th>{BK.map((b) => <th key={b.k} data-mid=""><i style={{ background: b.c }} />{b.k}</th>)}<th data-num="">Toplam</th><th data-num="">Ort. yaş</th></tr></thead>
          <tbody>{heat.map((c) => <tr key={c.n}><th scope="row"><button type="button" className="tc-link" title={c.n} onClick={() => show({ type: 'company', name: c.n })}>{c.n}</button></th>{BK.map((b) => { const v = c.ag[b.k], x = Math.sqrt(v / maxCell); return <td key={b.k} data-mid=""><span style={v ? { background: `color-mix(in srgb, var(--tc-chart) ${Math.round(8 + x * 44)}%, #fff)` } : undefined} data-tip={v ? `${c.n}\n${b.k} gün · ${fmtTon(v)} · ${pct((v / c.q) * 100)}` : undefined}>{v ? fmtTon(v) : '–'}</span></td>; })}<td data-num=""><b>{fmtTon(c.q)}</b></td><td data-num=""><Age d={c.a} /></td></tr>)}</tbody></table></div>
      </Card>
      <div className="cd-grid">
        <Card title="Tesisler" note="değere göre ilk 12">
          <ol className="sx-rank">{I.facs.map((f) => <li key={f.id}><button type="button" onClick={() => show({ type: 'facility', fac: f })}><b title={f.n || f.id}><i style={{ background: FACILITY_TYPES[f.type].color }} />{f.n || f.id}</b><Meter v={f.v} max={maxF} /><span className="num">${fmt(f.v)}</span><Age d={f.a} /></button></li>)}</ol>
          <ul className="sx-legend">{I.types.map((t) => <li key={t.k}><i style={{ background: t.c }} />{t.l}</li>)}</ul>
        </Card>
        <Card title="Ürün portföyü" note="Seviye 2, değere göre ilk 8">
          <ol className="sx-rank">{I.l2s.map((l) => <li key={l.n}><button type="button" onClick={() => show({ type: 'l2', name: l.n })}><b title={l.n}>{l.n}</b><Meter v={l.v} max={maxL} /><span className="num">${fmt(l.v)}</span><Age d={l.a} /></button></li>)}</ol>
        </Card>
      </div>
      {open?.type === 'company' && <GroupPanel title={open.name} sub="Şirket ayrıntısı" rows={gRows.filter((r) => (r[1] || r[0] || 'Diğer') === open.name)} onClose={close} onFac={(fac) => show({ type: 'facility', fac, only: (r) => (r[1] || r[0] || 'Diğer') === open.name, sub: open.name }, open)} />}
      {open?.type === 'l2' && <GroupPanel title={open.name} sub="Seviye 2 ayrıntısı" rows={gRows.filter((r) => (r[17] || 'Diğer') === open.name)} onClose={close} onFac={(fac) => show({ type: 'facility', fac, only: (r) => (r[17] || 'Diğer') === open.name, sub: open.name }, open)} />}
      {open?.type === 'facility' && <FacilityPanel fac={open.fac} sub={open.sub ? `${open.sub} stoğu` : undefined} rows={open.only ? gRows.filter(open.only) : gRows} onClose={close} onBack={goBack} />}
      {open?.type === 'critical' && <Drawer title="365 günden eski stok" sub={`${I.critCount} ürün`} onClose={close}><Facts items={[['Miktar', fmtTon(I.critQty)], ['Değer', '$' + fmt(I.critVal)], ['Pay', pct(I.critPct)], ['Ürün', fN(I.critCount)]]} /><h3 className="sx-sub">En değerli {I.critProds.length} ürün</h3><ul className="sx-lines">{I.critProds.map((p) => <Line key={p.n} x={p} val={'$' + fmt(p.v)} sub={`${fmtTon(p.q)}, ${p.sc} tesis`} onClick={() => show({ type: 'product', name: p.n }, open)} />)}</ul></Drawer>}
      {open?.type === 'product' && <ProductPanel name={open.name} rows={gRows} onClose={close} onBack={goBack} />}
    </>
  );
}
