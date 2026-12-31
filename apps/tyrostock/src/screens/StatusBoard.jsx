import { useMemo, useState } from 'react';
import { fN, fmtTon, pct, splitUnit } from '../lib/format';
import { applyView, byQty, densityOf, dmy, groupBy, growth, held, ITEM_FIELDS, LEVEL, levelOf, NONE, placesOf, summary } from '../lib/status';
import { useStatus } from '../lib/statusStore';
import { ScaleLegend, StatusFrame, signed, ton } from '../components/StatusBits';
import { OFF_MAP, StockMap } from '../components/StockMap';
import { TreeMap } from '../components/TreeMap';
import { Card, Empty, IconBtn, Info, Meter, Seg } from '../components/ui';

// STOK PANOSU: rapor gününün stoğu. Göstergeler · harita · ürün haritası · 12 aylık seyir · dağılım. İki gün arasındaki değişim Tarih Karşılaştırma sayfasındadır.
// Her çubuk, yer ve ürün bir filtredir: basınca bütün pano o seçime iner, ikinci basış kaldırır.
export const StatusBoard = () => <StatusFrame compare={false}><Board /></StatusFrame>;

/** Yoğunluğun paydası: `keys` dışındaki filtrelerden kalan stok. Bir yere ya da ürüne basınca kendi grafiğindeki renkler değişmez */
function useWhole(keys, only) {
  const { all, view, find } = useStatus();
  return useMemo(() => applyView(all, { ...view, f: Object.fromEntries(Object.entries(view.f).filter(([k]) => !keys.includes(k))) }, find).reduce((s, r) => (r.mass && r.q > 0 && (!only || only(r)) ? s + r.q : s), 0), [all, view.f, view.dep, view.seed, find, keys.join(), only]);
}
const PLACE = ['country', 'city', 'siteName', 'depotName'], PRODUCT = ['name', 'l3', 'l4', 'l5'], AT_HOME = (r) => r.country === 'Türkiye';

function Board() {
  const { rows: found } = useStatus(), rows = useMemo(() => found.filter(held), [found]), s = useMemo(() => summary(rows), [rows]);
  return (
    <>
      <Kpis s={s} />
      <Places rows={rows} />
      <Card title="Ürün haritası" info="Alan miktarı gösterir; renk ürünün toplam stoktaki payıdır: maviden turuncuya gittikçe stok yoğunlaşır. Bir ürüne basınca pano o ürüne iner." right={<ScaleLegend />}><Products rows={rows} /></Card>
      <Trend />
      <Split rows={rows} total={s.q} />
    </>
  );
}

function Kpis({ s }) {
  const { run } = useStatus(), [num, unit] = splitUnit(ton(s.q, fmtTon)), other = Object.entries(s.other);
  const cells = [
    { k: 'i', l: 'Ürün', v: fN(s.items), n: 'stoğu olan', tip: 'Rapor gününde stoğu bulunan farklı madde sayısı.' },
    { k: 's', l: 'Tesis ve depo', v: `${fN(s.sites)} / ${fN(s.depots)}`, n: 'stoğu olan', tip: 'Stoğu bulunan farklı tesis ve depo sayısı.' },
    { k: 't', l: 'Trader', v: fN(s.traders), n: 'projesi olan stokta', tip: 'Stoğun bağlı olduğu projelerin farklı trader sayısı.' },
  ];
  return (
    <section className="cd-sum st-kpis" aria-label="Özet">
      <div className="cd-sum-main st-hero"><span>Toplam stok, {dmy(run.query.date)}</span><span className="cd-sum-total"><b>{num}</b><small>{unit}</small></span>{other.length > 0 && <small>ayrıca {other.map(([u, v]) => `${fN(v)} ${u || 'birimsiz'}`).join(', ')}</small>}</div>
      <dl>{cells.map((c) => <div key={c.k}><dt>{c.l}<Info>{c.tip}</Info></dt><dd><b>{c.v}</b><small>{c.n}</small></dd></div>)}</dl>
    </section>
  );
}

function Places({ rows }) {
  const { view, setField } = useStatus(), f = view.f, [mode, setMode] = useState(() => (rows.filter((r) => r.country === 'Türkiye').length >= rows.length / 2 ? 'turkey' : 'world'));
  const key = mode === 'world' ? 'country' : 'city', places = useMemo(() => placesOf(rows, mode), [rows, mode]);
  const whole = useWhole(PLACE, mode === 'turkey' ? AT_HOME : undefined), look = useMemo(() => ({ color: (p) => densityOf(p.q, whole).c, note: (p) => `${ton(p.q)}, payı ${pct(whole > 0 ? (Math.max(0, p.q) / whole) * 100 : 0)} · ${p.fc} tesis` }), [whole]);
  const pick = (v) => { const next = f[key] === v ? '' : v; setField(key, next); if (!next) { setField('siteName', ''); setField('depotName', ''); } };
  const flip = (m) => { setMode(m); ['country', 'city', 'siteName', 'depotName'].forEach((k) => setField(k, '')); };
  // Yan liste: yer → tesis → depo
  const level = f.siteName ? 'depotName' : f[key] ? 'siteName' : key;
  const list = level === key ? places : groupBy(rows, level).filter((x) => x.q > 0).sort(byQty), max = list[0]?.q || 1;
  const back = f.depotName ? () => setField('depotName', '') : f.siteName ? () => setField('siteName', '') : () => setField(key, '');
  const title = f.depotName || f.siteName || f[key] || (mode === 'world' ? 'Ülkeler' : 'Şehirler'), what = { country: 'ülke', city: 'şehir', siteName: 'tesis', depotName: 'depo' }[level];
  return (
    <Card flush className="mp-card" title="Stok haritası" info="Daire miktarla büyür. Renk, yerin haritadaki toplam stoktan aldığı paydır: maviden turuncuya gittikçe stok yoğunlaşır. Bir yere basınca bütün pano oraya iner." right={<><ScaleLegend /><Seg label="Harita" value={mode} onChange={flip} options={[['world', 'Dünya', 'globe'], ['turkey', 'Türkiye', 'map']]} /></>}>
      <div className="mp-split">
        <StockMap mode={mode} places={places} selected={f[key]} onSelect={pick} look={look} />
        <div className="pp st-places">
          <header className="pp-head">{(f.depotName || f.siteName || f[key]) && <IconBtn icon="left" label="Geri" onClick={back} />}<div><h3 title={title}>{title}</h3><p>{fN(list.length)} {what}, miktara göre</p></div></header>
          <ul className="pp-list">{list.map((x) => <li key={x.k}><button type="button" aria-pressed={f[level] === x.k} onClick={() => (level === key ? pick(x.k) : setField(level, f[level] === x.k ? '' : x.k))}><span className="pp-name"><b title={x.n}>{x.n}</b><em>{ton(x.q, fmtTon)}</em></span><span className="pp-sub"><Meter v={Math.max(0, x.q)} max={max} color={densityOf(x.q, whole).c} />{level === key && OFF_MAP.has(x.k) && <small>haritada yeri yok</small>}</span></button></li>)}</ul>
        </div>
      </div>
    </Card>
  );
}

function Products({ rows }) {
  const { toggle, view } = useStatus(), whole = useWhole(PRODUCT);
  const groups = useMemo(() => {
    const m = new Map(); rows.forEach((r) => { if (!r.mass) return; if (!m.has(r.l3)) m.set(r.l3, []); m.get(r.l3).push(r); });
    return [...m.entries()].map(([n, list]) => ({ n, items: groupBy(list, 'name').filter((x) => x.q > 0).sort(byQty) })).map((g) => ({ ...g, q: g.items.reduce((s, x) => s + x.q, 0) })).filter((g) => g.q > 0).sort(byQty);
  }, [rows]);
  if (!groups.length) return <Empty icon="package" title="Gösterilecek stok yok" />;
  return <TreeMap groups={groups} whole={whole} selected={view.f.name} onPick={(n) => toggle('name', n)} onGroup={(n) => toggle('l3', n)} />;
}

const MON = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const bin = (v) => { const t = v / 1e6; return (Math.abs(t) < 10 ? t.toFixed(1) : t.toFixed(0)).replace('.', ',').replace('-', '−'); };
function Trend() {
  const { trend, run, view } = useStatus(), outside = Object.entries(view.f).some(([k, v]) => v && !ITEM_FIELDS.has(k)), max = Math.max(...(trend || []).map((p) => p.q), 0), big = max >= 1e6;
  const [first, last] = trend ? [trend[0], trend[trend.length - 1]] : [], avg = trend?.length ? trend.reduce((s, p) => s + p.q, 0) / trend.length : 0;
  return (
    <Card title="12 aylık seyir" note={big ? 'ay sonu stoğu, bin ton' : 'ay sonu stoğu, ton'} info="Her sütun o ay sonundaki stoktur, son sütun rapor günüdür. Renk, o günün stoğunu grafikteki sütunların ortalamasıyla karşılaştırır: mavi ortalamanın altı, turuncu üstüdür." right={<ScaleLegend scale={LEVEL} label="Renk: ortalamaya göre stok" />}>
      {outside && <p className="sx-hint">Seyir yalnız şirket ve ürün filtrelerine uyar; yer, trader ve proje seçimi burada uygulanmaz.</p>}
      {trend ? (
        <>
          <figure className="sx-cols st-trend" style={{ '--n': trend.length }} aria-label="Ay sonu stokları">
            {trend.map((p, i) => { const end = i === trend.length - 1; return <div key={p.date} data-now={end ? '' : undefined} data-tip={`${dmy(p.date)}\n${ton(p.q, fmtTon)}${avg > 0 ? ` · ortalamanın ${pct((Math.abs(p.q - avg) / avg) * 100)} ${p.q < avg ? 'altında' : 'üstünde'}` : ''}`}><span>{big ? bin(p.q) : fN(p.q / 1000)}</span><i style={{ height: `${max > 0 && p.q > 0 ? Math.max(1, (p.q / max) * 100) : 0}%`, background: levelOf(p.q, avg).c }} /><small>{end ? `${Number(p.date.slice(8))} ${MON[p.date.slice(5, 7) - 1]}` : MON[p.date.slice(5, 7) - 1]}</small></div>; })}
          </figure>
          <p className="st-foot">Ortalama {ton(avg, fmtTon)}. {dmy(first.date)} gününden bu yana {signed(last.q - first.q, fmtTon)}{growth(last.q, first.q) != null && ` (${growth(last.q, first.q) >= 0 ? '+' : '−'}${pct(Math.abs(growth(last.q, first.q)))})`}</p>
        </>
      ) : run.trendFail.length ? <Empty icon="alert" title="Seyir alınamadı">{run.trendFail.join(', ')} için ERP yanıt vermedi; öteki rakamlar etkilenmez.</Empty> : <div className="sx-loading" role="status"><i /><i /><i /><i /><i /><i /><span className="tc-sr-only">Seyir yükleniyor</span></div>}
    </Card>
  );
}

const SPLITS = [['l3', 'Kategori'], ['depotName', 'Depo'], ['mainName', 'Ana trader'], ['co', 'Şirket']];
function Split({ rows, total }) {
  const { toggle, view } = useStatus(), [by, setBy] = useState('l3'), whole = useWhole([by]);
  const all = useMemo(() => groupBy(rows, by).filter((x) => x.q > 0).sort(byQty), [rows, by]), list = all.slice(0, 9), max = list[0]?.q || 1, sum = total > 0 ? total : 1, top = all.slice(0, 3).reduce((s, x) => s + x.q, 0);
  return (
    <Card title="Dağılım" note={all.length > 3 ? `ilk 3 kaydın payı ${pct(Math.min(100, (top / sum) * 100))}` : `${all.length} kayıt`} right={<Seg label="Kırılım" value={by} onChange={setBy} options={SPLITS} />}>
      <ul className="st-rank">{list.map((x) => <li key={x.k}><button type="button" aria-pressed={view.f[by] === x.k} onClick={() => toggle(by, x.k)}><b title={x.n}>{x.n === NONE ? 'Tanımsız' : x.n}</b><Meter v={x.q} max={max} color={densityOf(x.q, whole).c} /><span className="num">{ton(x.q)}</span><small>{pct((x.q / sum) * 100)}</small></button></li>)}</ul>
      {all.length > list.length && <p className="st-foot">{fN(all.length - list.length)} kayıt daha: {ton(all.slice(9).reduce((s, x) => s + x.q, 0))}</p>}
    </Card>
  );
}
