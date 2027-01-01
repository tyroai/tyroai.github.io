// İçgörüler: kaynağın hesabı (`insightsOf`), yazı yerine görsel. Her satır ve her rakam arkasındaki stoğu açar (`lib/drill.js`).
import { useMemo } from 'react';
import { MEASURE } from '../demoSets';
import { groupRows, insightsOf } from '../lib/analysis';
import { BK, FACILITY_TYPES, bandOf } from '../lib/aging';
import { drill, goTo } from '../lib/drill';
import { barTon, fN, fmt, fmtTon, pct } from '../lib/format';
import { oldProducts, useMelt } from '../lib/melt';
import { nearLots } from '../lib/sights';
import { gGrp } from '../lib/stock';
import { useStock } from '../lib/store';
import { Icon } from '../components/Icons';
import { Age, Card, Meter } from '../components/ui';

const usd = (v) => `$${fmt(v)}`, most = (list, k) => [...list].sort((a, b) => b[k] - a[k])[0], tonsOf = (rows) => rows.reduce((s, r) => s + r[8], 0);

// ── Küçük görseller: oran, yan yana sütunlar, tek çizgide tesisler. Koyu olan anlatılan kayıttır ──
const Ratio = ({ v, c }) => <span className="in-viz in-ratio" aria-hidden="true"><i style={{ width: `${Math.max(2, v)}%`, background: c }} /></span>;
const Cols = ({ list, k, on, c }) => { const max = Math.max(...list.map((x) => x[k]), 1); return <span className="in-viz in-cols" aria-hidden="true">{list.map((x) => <i key={x.n} data-on={x === on ? '' : undefined} style={{ height: `${Math.max(6, (x[k] / max) * 100)}%`, background: x === on ? c : undefined }} />)}</span>; };
const Dots = ({ list, on }) => { const max = Math.max(...list.map((x) => x.a), 1); return <span className="in-viz in-dots" aria-hidden="true">{[...list].sort((a, b) => a.a - b.a).map((x) => <i key={x.id} data-on={x === on ? '' : undefined} style={{ left: `${(x.a / max) * 100}%`, background: bandOf(x.a).c }} />)}</span>; };

/** Öne çıkanlar ve önerilen adımlar: eşik ve öncelik `insightsOf`'taki gibi; yakında dolacak partiler ile en yaşlı şirket bu sürümün eki */
function storyOf(rows, D, I) {
  const grps = groupRows(rows, (r) => gGrp(r[0])).filter((g) => g.n !== 'Diğer').map((g) => ({ ...g, old: (tonsOf(rows.filter((r) => gGrp(r[0]) === g.n && r[27] > 365)) / (g.q || 1)) * 100 }));
  const worst = most(D.f, 'a'), oldGrp = most(grps, 'a'), risky = most(grps, 'old'), oldComp = most(I.comps, 'a'), rich = I.comps[0], near = nearLots(rows), old = oldProducts(rows), finds = [], acts = [];
  const group = (k, name) => ({ type: 'group', k, name }), find = (big, text, viz, to) => finds.push({ big, text, viz, to }), act = (pri, text, num, label, run) => acts.push({ pri, text, num, label, run });
  if (I.critPct > 0) find(pct(I.critPct), `Bir yılı aşan stok, ${usd(I.critVal)}`, <Ratio v={I.critPct} c="var(--age-6, #7c1530)" />, { type: 'old', from: 365 });
  if (worst) find(worst.n || worst.id, `En yaşlı tesis, ${fN(worst.a)} gün`, <Dots list={D.f} on={worst} />, { type: 'facility', id: worst.id });
  if (grps.length > 1) find(oldGrp.n, `En yaşlı şirket grubu, ${fN(oldGrp.a)} gün`, <Cols list={grps} k="a" on={oldGrp} c={bandOf(oldGrp.a).c} />, group('grp', oldGrp.n));
  if (I.comps.length > 1) find(oldComp.n, `En yaşlı şirket, ${fN(oldComp.a)} gün`, <Cols list={I.comps.slice(0, 9)} k="a" on={oldComp} c={bandOf(oldComp.a).c} />, group('comp', oldComp.n));
  if (I.comps.length > 1) find(rich.n, `En değerli stok, ${usd(rich.v)}`, <Cols list={I.comps.slice(0, 9)} k="v" on={rich} c="var(--tc-chart)" />, group('comp', rich.n));
  if (old.length) act('Yüksek', 'Eski ürünleri erit', usd(I.critVal), 'Ürünleri aç', () => drill({ type: 'old', from: 365 }));
  if (near.length) act('Yüksek', 'Bir yılı dolduracak partileri sat', fmtTon(tonsOf(near)), 'Partileri aç', () => drill({ type: 'lots' }));
  if (worst?.a > 180) act('Yüksek', `${worst.n || worst.id}: çıkışı hızlandır`, `${fN(worst.a)} gün`, 'Tesisi aç', () => drill({ type: 'facility', id: worst.id }));
  if (risky?.old > 5) act('Yüksek', `${risky.n} grubunun eski payını düşür`, pct(risky.old), 'Grubu aç', () => drill(group('grp', risky.n)));
  if (I.pct180 > 15) act('Orta', '180 günü aşan payı düşür', pct(I.pct180), 'Ürünleri aç', () => drill({ type: 'old', from: 180 }));
  if (grps.length > 1) { const gap = oldGrp.a - Math.min(...grps.map((g) => g.a)); if (gap > 30) act('Orta', 'Grupların yaş farkını dengele', `${fN(gap)} gün`, 'Kırılımı aç', () => goTo('breakdown')); }
  if (oldComp && I.comps.length > 1 && oldComp.a > 120) act('Orta', `${oldComp.n}: yaşlı stoğu sat`, `${fN(oldComp.a)} gün`, 'Şirketi aç', () => drill(group('comp', oldComp.n)));
  return { finds: finds.slice(0, 5), acts: acts.slice(0, 5) };
}

export function Insights() {
  const { gRows, calcRows, D } = useStock(), list = useMelt();
  const I = useMemo(() => insightsOf(gRows, D), [gRows, D]), S = useMemo(() => storyOf(gRows, D, I), [gRows, D, I]), melt = oldProducts(calcRows).filter((p) => list.includes(p.n));
  const heat = I.comps.slice(0, 10), maxCell = Math.max(...heat.flatMap((c) => Object.values(c.ag)), 1), maxF = I.facs[0]?.v || 1, maxL = I.l2s[0]?.v || 1;
  const cell = (c, label, big, small, to, off) => <div key={label} data-act=""><dt><i style={{ background: c }} />{label}</dt><dd><button type="button" disabled={off} onClick={() => drill(to)}><b>{big}</b></button><small>{small}</small></dd></div>;
  return (
    <>
      <div className="cd-grid">
        <Card title="Öne çıkanlar" className="in-finds" info="Bulgular, filtredeki verinin sabit kurallarla taranmasıyla çıkar.">
          <ul>{S.finds.map((f) => <li key={f.text}><button type="button" onClick={() => drill(f.to)}><span><b title={f.big}>{f.big}</b><small>{f.text}</small></span>{f.viz}<Icon name="right" size={15} /></button></li>)}</ul>
        </Card>
        <Card title="Önerilen adımlar" className="in-acts">
          <ol>{S.acts.map((a) => <li key={a.text}><span className="in-pri" data-pri={a.pri}>{a.pri}</span><b title={a.text}>{a.text}</b><span className="num">{a.num}</span><button type="button" className="tc-btn" data-variant="ghost" data-size="sm" aria-label={`${a.text}: ${a.label}`} onClick={a.run}>{a.label}</button></li>)}</ol>
        </Card>
      </div>
      <section className="cd-sum cd-strip" aria-label="Eski stok">
        <dl>
          {melt.length > 0 && cell('var(--tc-chart)', 'Eritme listesi', `${fN(melt.length)} ürün`, `${fmtTon(melt.reduce((s, p) => s + p.q, 0))}, ${usd(melt.reduce((s, p) => s + p.v, 0))}`, { type: 'melt' })}
          {cell('var(--age-6, #7c1530)', '365 günden eski', fmtTon(I.critQty), `${usd(I.critVal)}, payı ${pct(I.critPct)}`, { type: 'old', from: 365 }, !I.critQty)}
          {cell('var(--age-5, #cf3a3a)', '180 gün ve üstü', fmtTon(I.qty180), `payı ${pct(I.pct180)}`, { type: 'old', from: 180 }, !I.qty180)}
          {I.types.map((t) => cell(t.c, t.l, `${fN(t.count)} tesis`, fmtTon(t.q), { type: 'kind', k: t.k }))}
        </dl>
      </section>
      <Card flush title="Şirketlerin stok yaşı" info="Koyu hücre, o yaş aralığında daha çok stok demektir. Bütün hücreler aynı ölçeği kullanır." note={`stok miktarı (${MEASURE.chart})`}>
        <div className="sx-tablewrap"><table className="cd-table in-heat"><thead><tr><th>Şirket</th>{BK.map((b) => <th key={b.k} data-mid=""><i style={{ background: b.c }} />{b.k}</th>)}<th data-num="">Toplam</th><th data-num="">Ort. yaş</th></tr></thead>
          <tbody>{heat.map((c) => <tr key={c.n}><th scope="row"><button type="button" className="tc-link" title={c.n} onClick={() => drill({ type: 'group', k: 'comp', name: c.n })}>{c.n}</button></th>{BK.map((b) => { const v = c.ag[b.k], x = Math.sqrt(v / maxCell); return <td key={b.k} data-mid="">{v ? <button type="button" style={{ background: `color-mix(in srgb, var(--tc-chart) ${Math.round(8 + x * 44)}%, var(--d-card, #fff))` }} aria-label={`${c.n}, ${b.k} gün: ${fmtTon(v)}`} data-tip={`${c.n}\n${b.k} gün · ${fmtTon(v)} · ${pct((v / c.q) * 100)}`} onClick={() => drill({ type: 'group', k: 'comp', name: c.n, bucket: b.k })}>{barTon(v)}</button> : <span>–</span>}</td>; })}<td data-num=""><b>{fmtTon(c.q)}</b></td><td data-num=""><Age d={c.a} /></td></tr>)}</tbody></table></div>
      </Card>
      <div className="cd-grid">
        <Card title="Tesisler" note="değere göre ilk 12">
          <ol className="sx-rank">{I.facs.map((f) => <li key={f.id}><button type="button" onClick={() => drill({ type: 'facility', id: f.id })}><b title={f.n || f.id}><i style={{ background: FACILITY_TYPES[f.type].color }} />{f.n || f.id}</b><Meter v={f.v} max={maxF} /><span className="num">{usd(f.v)}</span><Age d={f.a} /></button></li>)}</ol>
          <ul className="sx-legend">{I.types.map((t) => <li key={t.k}><i style={{ background: t.c }} />{t.l}</li>)}</ul>
        </Card>
        <Card title="Ürün portföyü" note="Seviye 2, değere göre ilk 8">
          <ol className="sx-rank">{I.l2s.map((l) => <li key={l.n}><button type="button" onClick={() => drill({ type: 'group', k: 'l2', name: l.n })}><b title={l.n}>{l.n}</b><Meter v={l.v} max={maxL} /><span className="num">{usd(l.v)}</span><Age d={l.a} /></button></li>)}</ol>
        </Card>
      </div>
    </>
  );
}
