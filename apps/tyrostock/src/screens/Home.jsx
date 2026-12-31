import { useMemo, useRef, useState } from 'react';
import { BK, FACILITY_TYPES } from '../lib/aging';
import { fN, fmt, fmtTon, pct, shortNum, shortTon, splitUnit } from '../lib/format';
import { useStock } from '../lib/store';
import { PlacePanel } from '../components/PlacePanel';
import { StockMap } from '../components/StockMap';
import { Delta, TrendPanel } from '../components/TrendPanel';
import { AgingBar, AgingLegend, Card, Info, Meter, Seg } from '../components/ui';

// YAŞLANDIRMA PANOSU (açılış sayfası): tek özet kartı (her gösterge eğilimini açar) · harita ve yer paneli · yaş dağılımı ve tesis türleri
export function Home() {
  const { D, DW, gRows } = useStock();
  const [mode, setMode] = useState('world'), [place, setPlace] = useState(null), [metric, setMetric] = useState(null);
  const pctBy = useRef({});
  const crit = useMemo(() => gRows.reduce((s, r) => s + (r[27] >= 180 ? r[8] : 0), 0), [gRows]);
  const total = D.s.totalQty || 1;
  const kpis = [
    { k: 'qty', label: 'Toplam stok', sub: 'Miktar', v: fmtTon(D.s.totalQty), fmt: fmtTon, short: shortTon, tip: 'Filtredeki bütün tesislerin toplam miktarı.' },
    { k: 'value', label: 'Toplam değer', sub: 'USD değer', v: '$' + fmt(D.s.totalVal), note: 'miktar × birim fiyat', fmt: (x) => '$' + fmt(x), short: (x) => '$' + shortNum(x), tip: 'Her satırın miktarı ile raporlama para birimindeki birim fiyatının çarpımı, toplanmış.' },
    { k: 'avgAge', label: 'Ortalama yaş', sub: 'FIFO, gün', v: `${fN(D.s.avgAge)} gün`, note: 'miktar ağırlıklı', fmt: (x) => `${Math.round(x)} gün`, short: (x) => String(Math.round(x)), tip: 'Miktarla ağırlıklandırılmış PurchFIFO günü: Σ(miktar × gün) ÷ Σ miktar.' },
    { k: 'criticalStock', label: 'Kritik stok', sub: '180 gün ve üzeri miktar', v: fmtTon(crit), note: `${pct((crit / total) * 100)}, 180 gün ve üzeri`, fmt: fmtTon, short: shortTon, tip: 'PurchFIFO yaşı 180 gün ve üzeri olan miktar ve toplam stoktaki payı.' },
    { k: 'facilities', label: 'Tesis', sub: 'Tesis sayısı', v: fN(D.s.facilityCount), note: 'öz, fason ve dış', fmt: fN, short: fN, tip: 'Stoğu bulunan farklı tesis kodu sayısı.' },
    { k: 'wh', still: true, label: 'Depo', v: fN(D.s.whCount), note: 'tesislerdeki ambar', tip: 'Stoğu bulunan farklı tesis ve ambar çifti sayısı.' },
    { k: 'products', label: 'Aktif ürün', sub: 'Ürün sayısı', v: fN(D.s.prodCount), note: 'farklı ürün adı', fmt: fN, short: fN, tip: 'Stokta bulunan farklı ürün adı sayısı.' },
  ];
  const [main, ...rest] = kpis, open = kpis.find((k) => k.k === metric);
  const places = mode === 'world' ? DW.countries : D.ct;
  const types = Object.entries(FACILITY_TYPES).map(([k, t]) => { const f = D.f.filter((x) => x.type === k), q = f.reduce((s, x) => s + x.q, 0); return { k, ...t, count: f.length, q, a: q ? Math.round(f.reduce((s, x) => s + x.a * x.q, 0) / q) : 0 }; }).filter((t) => t.count);
  const maxAg = Math.max(...Object.values(D.ag), 1), maxType = Math.max(...types.map((t) => t.q), 1);
  const [num, unit] = splitUnit(main.v);

  return (
    <>
      <section className="cd-sum" aria-label="Özet">
        <div className="cd-sum-main">
          <button type="button" className="cd-sum-hit" onClick={() => setMetric('qty')} aria-label={`Toplam stok ${main.v}, eğilimi aç`}><span>Toplam stok</span><span className="cd-sum-total"><b>{num}</b><small>{unit}</small>{pctBy.current.qty != null && <Delta v={pctBy.current.qty} />}</span></button>
          <AgingBar ag={D.ag} total={D.s.totalQty} />
          <AgingLegend />
        </div>
        <dl>{rest.map((k) => (
          <div key={k.k} data-act={k.still ? undefined : ''}>
            <dt>{k.label}<Info>{k.tip}</Info></dt>
            <dd>{k.still ? <b>{k.v}</b> : <button type="button" onClick={() => setMetric(k.k)} aria-label={`${k.label} ${k.v}, eğilimi aç`}><b>{k.v}</b></button>}<small>{k.note}{pctBy.current[k.k] != null && <Delta v={pctBy.current[k.k]} />}</small></dd>
          </div>
        ))}</dl>
      </section>

      <Card flush className="mp-card" title="Stok haritası" info="Daire miktarla büyür. Renk, o yerdeki stoğun ortalama yaşını gösterir. Bir yere basınca sağda tesisleri, depoları ve ürünleri açılır." right={<Seg label="Harita" value={mode} onChange={(m) => { setMode(m); setPlace(null); }} options={[['world', 'Dünya', 'globe'], ['turkey', 'Türkiye', 'map']]} />}>
        <div className="mp-split">
          <StockMap mode={mode} places={places} selected={place} onSelect={setPlace} />
          <PlacePanel mode={mode} places={places} data={mode === 'world' ? DW : D} rows={gRows} selected={place} onSelect={setPlace} />
        </div>
      </Card>

      <div className="cd-grid">
        <Card title="Yaş dağılımı" note="stok miktarı, gün aralığına göre">
          <figure className="sx-cols" data-aging="" style={{ '--n': BK.length }} aria-label="Yaş dağılımı">
            {BK.map((b) => <div key={b.k} data-tip={`${b.k} gün\n${fmtTon(D.ag[b.k])} · ${pct((D.ag[b.k] / total) * 100)}`}><span>{shortTon(D.ag[b.k])}<em>{pct((D.ag[b.k] / total) * 100)}</em></span><i style={{ height: `${D.ag[b.k] ? Math.max(1, (D.ag[b.k] / maxAg) * 100) : 0}%`, background: b.c }} /><small>{b.k}</small></div>)}
          </figure>
        </Card>
        <Card title="Tesis türleri" note={`${fN(D.s.facilityCount)} tesis`}>
          <ul className="sx-rows">
            {types.map((t) => <li key={t.k}><div className="sx-row"><span className="sx-row-name"><i style={{ background: t.color }} /><b>{t.label}</b><small>{t.count} tesis</small></span><Meter v={t.q} max={maxType} color={t.color} tip={`${t.label}\n${fmtTon(t.q)} · ${pct((t.q / total) * 100)}`} /><span className="sx-row-val"><b>{fmtTon(t.q)}</b><small>{pct((t.q / total) * 100)} · ort. {t.a} gün</small></span></div></li>)}
          </ul>
        </Card>
      </div>
      {open && <TrendPanel metric={open} onClose={() => setMetric(null)} onPct={(k, v) => { pctBy.current[k] = v; }} />}
    </>
  );
}
