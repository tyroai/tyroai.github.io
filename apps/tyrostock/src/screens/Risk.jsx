import { useMemo, useState } from 'react';
import { groupRows, riskOf } from '../lib/analysis';
import { BK, bucketOf } from '../lib/aging';
import { fN, fmt, fmtTon, pct } from '../lib/format';
import { useStock } from '../lib/store';
import { Icon } from '../components/Icons';
import { Age, AgingBar, Card, Drawer, Empty, Meter, Seg } from '../components/ui';

export const Facts = ({ items }) => <dl className="sx-facts">{items.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>;
/** Panel satırı: ad · alt bilgi · miktar / değer · yaş */
export const Line = ({ x, sub, val = fmtTon(x.q), onClick, age = true }) => {
  const body = <><span className="sx-line-name"><b title={x.n}>{x.n}</b>{sub && <small>{sub}</small>}</span><span className="sx-line-val"><b>{val}</b>{age && <Age d={x.a} />}</span>{onClick && <Icon name="right" size={15} />}</>;
  return <li>{onClick ? <button type="button" className="sx-line" onClick={onClick}>{body}</button> : <div className="sx-line">{body}</div>}</li>;
};
const byQty = (a, b) => b.q - a.q;

export function ProductPanel({ name, rows, onClose, onBack }) {
  const list = useMemo(() => rows.filter((r) => (r[3] || 'Diğer') === name), [rows, name]), p = groupRows(list, (r) => r[3])[0], sites = useMemo(() => groupRows(list, (r) => r[10] || r[9]).sort(byQty), [list]);
  if (!p) return null;
  return (
    <Drawer title={name} sub="Ürün ayrıntısı" onClose={onClose} onBack={onBack}>
      <Facts items={[['Miktar', fmtTon(p.q)], ['Değer', '$' + fmt(p.v)], ['Ort. yaş', `${fN(p.a)} gün`], ['Tesis', fN(p.sc)]]} />
      <AgingBar ag={p.ag} total={p.q} />
      <h3 className="sx-sub">Tesislere göre</h3>
      <ul className="sx-lines">{sites.map((s) => <Line key={s.n} x={s} sub={`$${fmt(s.v)}`} />)}</ul>
    </Drawer>
  );
}

export function FacilityPanel({ fac, rows, onClose, onBack, sub = 'Tesis ayrıntısı' }) {
  const [tab, setTab] = useState(19), list = useMemo(() => rows.filter((r) => r[9] === fac.id), [rows, fac.id]), items = useMemo(() => groupRows(list, (r) => r[tab]).sort(byQty), [list, tab]), all = groupRows(list, () => 'x')[0];
  return (
    <Drawer title={fac.n || fac.id} sub={sub} onClose={onClose} onBack={onBack}>
      <Facts items={[['Miktar', fmtTon(fac.q)], ['Değer', '$' + fmt(fac.v)], ['Ort. yaş', `${fN(fac.a)} gün`], ['Depo', fN(fac.wc)]]} />
      {all && <AgingBar ag={all.ag} total={all.q} />}
      <div className="sx-tools"><Seg label="Kırılım" value={tab} onChange={setTab} options={[[19, 'Seviye 3'], [17, 'Seviye 2'], [3, 'Ürünler']]} /></div>
      <ul className="sx-lines">{items.map((x) => <Line key={x.n} x={x} sub={`$${fmt(x.v)}`} />)}</ul>
    </Drawer>
  );
}

function BucketPanel({ k, rows, total, onClose }) {
  const list = useMemo(() => rows.filter((r) => bucketOf(r[27]) === k), [rows, k]), prods = useMemo(() => groupRows(list, (r) => r[3]).sort((a, b) => b.v - a.v), [list]), v = prods.reduce((s, p) => s + p.v, 0);
  return (
    <Drawer title={`${k} gün`} sub="Bu yaştaki stoğun değeri" onClose={onClose}>
      <Facts items={[['Değer', '$' + fmt(v)], ['Pay', pct(total ? (v / total) * 100 : 0)], ['Ürün', fN(prods.length)], ['Satır', fN(list.length)]]} />
      <h3 className="sx-sub">En değerli {Math.min(15, prods.length)} ürün</h3>
      <ul className="sx-lines">{prods.slice(0, 15).map((p) => <Line key={p.n} x={p} val={'$' + fmt(p.v)} sub={fmtTon(p.q)} />)}</ul>
    </Drawer>
  );
}

function Ranking({ title, info, a, b, mode, onPick }) {
  const [side, setSide] = useState(0), list = side ? b.list : a.list, max = Math.max(...list.map((p) => (mode === 'age' ? p.a : p.q)), 1);
  return (
    <Card title={title} info={info} right={<Seg label={title} value={side} onChange={setSide} options={[[0, a.l], [1, b.l]]} />}>
      {!list.length ? <Empty title="Bu seçimde ürün yok" /> : <ol className="sx-rank">{list.map((p) => <li key={p.n}><button type="button" onClick={() => onPick(p.n)}><b title={p.n}>{p.n}</b><Meter v={mode === 'age' ? p.a : p.q} max={max} color={mode === 'age' ? BK.find((x) => x.k === bucketOf(p.a)).c : undefined} />{mode === 'age' ? <><Age d={p.a} /><small>{fmtTon(p.q)}</small></> : <><span className="num">{fmtTon(p.q)}</span><Age d={p.a} /></>}</button></li>)}</ol>}
    </Card>
  );
}

// RİSK RADARI: tesislerin risk bandı · değerin yaşa göre dağılımı · ürün sıralamaları
export function Risk() {
  const { gRows, D } = useStock();
  const R = useMemo(() => riskOf(gRows, D), [gRows, D]);
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null), tq = D.s.totalQty || 1, maxV = Math.max(...Object.values(R.value), 1), band = open?.band && R.bands.find((b) => b.k === open.band);
  return (
    <>
      <section className="cd-sum cd-bands" aria-label="Risk özeti">
        <header><div className="tc-title"><h2>Tesislerin risk durumu</h2></div><small>{fN(D.f.length)} tesis, ortalama stok yaşına göre</small></header>
        <div className="sx-stack" data-tall="">{R.bands.filter((b) => b.qty > 0).map((b) => <button key={b.k} type="button" style={{ flexGrow: b.qty / tq, background: b.c }} data-tip={`${b.l}, ${b.r}\n${b.count} tesis · ${fmtTon(b.qty)} · ${pct((b.qty / tq) * 100)}`} aria-label={`${b.l}: ${b.count} tesis`} onClick={() => setOpen({ band: b.k })} />)}</div>
        <dl>{R.bands.map((b) => <div key={b.k} data-act=""><dt><i style={{ background: b.c }} />{b.l}<span>{b.r}</span></dt><dd><button type="button" onClick={() => setOpen({ band: b.k })}><b>{b.count} tesis</b></button><small>{fmtTon(b.qty)}, {pct((b.qty / tq) * 100)}</small></dd></div>)}</dl>
      </section>
      <Card title="Stok değerinin yaşı" info="Her satırın değeri (miktar × birim fiyat $) kendi yaşına göre dağıtılır. Bir sütuna basınca o yaştaki en değerli ürünler açılır." note={`toplam $${fmt(R.valueTotal)}`}>
        <figure className="sx-cols" data-aging="" style={{ '--n': BK.length }}>
          {BK.map((b) => { const share = R.valueTotal ? (R.value[b.k] / R.valueTotal) * 100 : 0; return <button key={b.k} type="button" disabled={!R.value[b.k]} aria-label={`${b.k} gün: $${fmt(R.value[b.k])}`} data-tip={`${b.k} gün\n$${fmt(R.value[b.k])} · ${pct(share)}`} onClick={() => setOpen({ bucket: b.k })}><span>${fmt(R.value[b.k])}<em>{pct(share)}</em></span><i style={{ height: `${R.value[b.k] ? Math.max(1, (R.value[b.k] / maxV) * 100) : 0}%`, background: b.c }} /><small>{b.k}</small></button>; })}
        </figure>
      </Card>
      <div className="cd-grid">
        <Ranking title="Ürünlerin yaşı" info="En az 1 ton stoğu olan ürünler." mode="age" a={{ l: 'En yaşlı 10', list: R.oldest }} b={{ l: 'En genç 10', list: R.youngest }} onPick={(product) => setOpen({ product })} />
        <Ranking title="Ürünlerin miktarı" mode="qty" a={{ l: 'En çok 10', list: R.top }} b={{ l: 'En az 10', list: R.bottom }} onPick={(product) => setOpen({ product })} />
      </div>
      {open?.product && <ProductPanel name={open.product} rows={gRows} onClose={close} />}
      {open?.bucket && <BucketPanel k={open.bucket} rows={gRows} total={R.valueTotal} onClose={close} />}
      {band && !open.fac && <Drawer title={`${band.l} tesisler`} sub={`${band.r}, ${band.count} tesis, ${fmtTon(band.qty)}`} onClose={close}>{band.facs.length ? <ul className="sx-lines">{band.facs.map((f) => <Line key={f.id} x={{ ...f, n: f.n || f.id }} sub={`${f.wc} depo, ${f.pc} ürün`} onClick={() => setOpen({ band: band.k, fac: f })} />)}</ul> : <Empty icon="factory" title="Bu bantta tesis yok" />}</Drawer>}
      {band && open.fac && <FacilityPanel fac={open.fac} rows={gRows} onClose={close} onBack={() => setOpen({ band: band.k })} />}
    </>
  );
}
