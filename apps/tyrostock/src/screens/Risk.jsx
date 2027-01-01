import { MEASURE } from '../demoSets';
import { useMemo, useState } from 'react';
import { riskOf } from '../lib/analysis';
import { BK, bucketOf } from '../lib/aging';
import { fN, fmt, fmtTon, pct } from '../lib/format';
import { drill } from '../lib/drill';
import { useStock } from '../lib/store';
import { Icon } from '../components/Icons';
import { Age, Card, Empty, Meter, Seg } from '../components/ui';

export const Facts = ({ items }) => <dl className="sx-facts">{items.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>;
export const Line = ({ x, sub, val = fmtTon(x.q), onClick, age = true }) => {
  const body = <><span className="sx-line-name"><b title={x.n}>{x.n}</b>{sub && <small>{sub}</small>}</span><span className="sx-line-val"><b>{val}</b>{age && <Age d={x.a} />}</span>{onClick && <Icon name="right" size={15} />}</>;
  return <li>{onClick ? <button type="button" className="sx-line" onClick={onClick}>{body}</button> : <div className="sx-line">{body}</div>}</li>;
};
const byQty = (a, b) => b.q - a.q;

function Ranking({ title, info, a, b, mode, onPick }) {
  const [side, setSide] = useState(0), list = side ? b.list : a.list, max = Math.max(...list.map((p) => (mode === 'age' ? p.a : p.q)), 1);
  return (
    <Card title={title} info={info} right={<Seg label={title} value={side} onChange={setSide} options={[[0, a.l], [1, b.l]]} />}>
      {!list.length ? <Empty title="Bu seçimde ürün yok" /> : <ol className="sx-rank">{list.map((p) => <li key={p.n}><button type="button" onClick={() => onPick(p.n)}><b title={p.n}>{p.n}</b><Meter v={mode === 'age' ? p.a : p.q} max={max} color={mode === 'age' ? BK.find((x) => x.k === bucketOf(p.a)).c : undefined} />{mode === 'age' ? <><Age d={p.a} /><small>{fmtTon(p.q)}</small></> : <><span className="num">{fmtTon(p.q)}</span><Age d={p.a} /></>}</button></li>)}</ol>}
    </Card>
  );
}

export function Risk() {
  const { gRows, D } = useStock();
  const R = useMemo(() => riskOf(gRows, D), [gRows, D]);
  const tq = D.s.totalQty || 1, maxV = Math.max(...Object.values(R.value), 1);
  return (
    <>
      <section className="cd-sum cd-bands" aria-label="Risk özeti">
        <header><div className="tc-title"><h2>Tesislerin risk durumu</h2></div><small>{fN(D.f.length)} tesis, ortalama stok yaşına göre</small></header>
        <div className="sx-stack" data-tall="">{R.bands.filter((b) => b.qty > 0).map((b) => <button key={b.k} type="button" style={{ flexGrow: b.qty / tq, background: b.c }} data-tip={`${b.l}, ${b.r}\n${b.count} tesis · ${fmtTon(b.qty)} · ${pct((b.qty / tq) * 100)}`} aria-label={`${b.l}: ${b.count} tesis`} onClick={() => drill({ type: 'band', k: b.k })} />)}</div>
        <dl>{R.bands.map((b) => <div key={b.k} data-act=""><dt><i style={{ background: b.c }} />{b.l}<span>{b.r}</span></dt><dd><button type="button" onClick={() => drill({ type: 'band', k: b.k })}><b>{b.count} tesis</b></button><small>{fmtTon(b.qty)}, {pct((b.qty / tq) * 100)}</small></dd></div>)}</dl>
      </section>
      <Card title="Stok değerinin yaşı" info="Her satırın değeri (miktar × birim fiyat $) kendi yaşına göre dağıtılır. Bir sütuna basınca o yaştaki en değerli ürünler açılır." note={`toplam $${fmt(R.valueTotal)}`}>
        <figure className="sx-cols" data-aging="" style={{ '--n': BK.length }}>
          {BK.map((b) => { const share = R.valueTotal ? (R.value[b.k] / R.valueTotal) * 100 : 0; return <button key={b.k} type="button" disabled={!R.value[b.k]} aria-label={`${b.k} gün: $${fmt(R.value[b.k])}`} data-tip={`${b.k} gün\n$${fmt(R.value[b.k])} · ${pct(share)}`} onClick={() => drill({ type: 'bucket', k: b.k, by: 'v' })}><span>${fmt(R.value[b.k])}<em>{pct(share)}</em></span><i style={{ height: `${R.value[b.k] ? Math.max(1, (R.value[b.k] / maxV) * 100) : 0}%`, background: b.c }} /><small>{b.k}</small></button>; })}
        </figure>
      </Card>
      <div className="cd-grid">
        <Ranking title="Ürünlerin yaşı" info={`En az ${MEASURE.least} stoğu olan ürünler.`} mode="age" a={{ l: 'En yaşlı 10', list: R.oldest }} b={{ l: 'En genç 10', list: R.youngest }} onPick={(product) => drill({ type: 'product', name: product })} />
        <Ranking title="Ürünlerin miktarı" mode="qty" a={{ l: 'En çok 10', list: R.top }} b={{ l: 'En az 10', list: R.bottom }} onPick={(product) => drill({ type: 'product', name: product })} />
      </div>
    </>
  );
}
