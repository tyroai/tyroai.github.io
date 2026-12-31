import { useEffect, useMemo, useState } from 'react';
import { fetchKPITrend } from '../dataverseService';
import { fN, pct } from '../lib/format';
import { CGRP } from '../lib/stock';
import { useStock } from '../lib/store';
import { MONTHS_TR, getMonthlyPoints, getQuarterlyPoints, getYearlyPoints } from '../lib/trend';
import { Icon } from './Icons';
import { Btn, Drawer, Empty, Info, Seg } from './ui';

const day = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : '—'; };
export const Delta = ({ v }) => (v == null ? <span className="sx-delta">—</span> : <span className="sx-delta"><Icon name={v >= 0 ? 'up' : 'dn'} size={13} w={2} />{pct(Math.abs(v))}</span>);

/** GÖSTERGE EĞİLİMİ: ayların ilk haftasındaki rapor (son ay için en güncel). Filtre ve arama eğilime de uygulanır */
export function TrendPanel({ metric, onClose, onPct }) {
  const { auth, filter, query, incTransit, incFark } = useStock();
  const [state, setState] = useState({ loading: true, error: '', raw: [] }), [mode, setMode] = useState('month'), [year, setYear] = useState(new Date().getFullYear()), [month, setMonth] = useState(null), [tick, setTick] = useState(0);
  useEffect(() => {
    if (!auth.account) { setState({ loading: false, error: 'signin', raw: [] }); return undefined; }
    let live = true;
    setState({ loading: true, error: '', raw: [] });
    const { grp, ...gf } = filter, terms = query.trim().split(/\s+/).filter(Boolean);
    if (grp) gf.grpCompanies = Object.keys(CGRP).filter((k) => CGRP[k] === grp);
    if (terms.length) gf.searchTerms = terms;
    fetchKPITrend(auth.account, { ...gf, incTransit, incFark }, metric.k).then((raw) => live && setState({ loading: false, error: '', raw })).catch((e) => live && setState({ loading: false, error: e.message || 'Bilinmeyen hata', raw: [] }));
    return () => { live = false; };
  }, [metric.k, auth.account, filter, query, incTransit, incFark, tick]);

  const years = useMemo(() => [...new Set(state.raw.map((d) => new Date(d.date).getFullYear()))].sort(), [state.raw]);
  useEffect(() => { if (years.length && !years.includes(year)) setYear(years[years.length - 1]); }, [years]);
  const points = useMemo(() => { if (mode === 'year') return getYearlyPoints(state.raw); if (mode === 'quarter') return getQuarterlyPoints(state.raw, year); const all = getMonthlyPoints(state.raw, year); return month === null ? all : all.filter((p) => p.month === month); }, [state.raw, mode, year, month]);
  const valid = points.filter((p) => p.value != null), max = Math.max(...valid.map((p) => p.value), 0);
  const change = valid.length > 1 && valid[valid.length - 2].value ? ((valid[valid.length - 1].value - valid[valid.length - 2].value) / valid[valid.length - 2].value) * 100 : null;
  useEffect(() => { if (change != null) onPct(metric.k, change); }, [change, metric.k]);
  const avg = valid.length ? valid.reduce((s, p) => s + p.value, 0) / valid.length : 0, span = valid.length > 1 && valid[0].value ? ((valid[valid.length - 1].value - valid[0].value) / valid[0].value) * 100 : null;
  const trader = filter.trader || filter.mtrader;

  return (
    <Drawer wide title={metric.label} sub={`${metric.sub} eğilimi`} onClose={onClose}>
      <div className="sx-tools">
        <Seg label="Dönem" value={mode} onChange={setMode} options={[['month', 'Aylık'], ['quarter', 'Çeyreklik'], ['year', 'Yıllık']]} />
        {mode !== 'year' && years.length > 0 && <Seg label="Yıl" value={year} onChange={setYear} options={years.map((y) => [y, y])} />}
        {mode === 'month' && <label className="tc-field tc-select"><span className="tc-sr-only">Ay</span><select value={month ?? ''} onChange={(e) => setMonth(e.target.value === '' ? null : Number(e.target.value))}><option value="">Bütün aylar</option>{MONTHS_TR.map((m, i) => <option key={m} value={i}>{m}</option>)}</select><Icon name="down" size={15} /></label>}
        <Info>Her ay için ilk haftanın raporu alınır; son ay için en güncel rapor kullanılır. Veri Ocak 2025'te başlar.</Info>
      </div>
      {query.trim() && <p className="sx-hint"><Icon name="alert" size={15} />Arama eğilime ERP'de uygulanır; trader, şirket grubu ya da proje kimliğiyle yapılan arama orada sonuç vermez.</p>}
      {trader && <p className="sx-hint"><Icon name="alert" size={15} />Trader filtresi eğilime uygulanamıyor; aşağıdaki değerler bütün traderları kapsar.</p>}
      {state.loading ? <div className="sx-loading" role="status"><i /><i /><i /><i /><i /><i /><span className="tc-sr-only">Eğilim yükleniyor</span></div>
        : state.error === 'signin' ? <Empty icon="user" title="Eğilim için giriş gerekir">Geçmiş raporlar ERP'den okunur; Microsoft hesabıyla girince burada görünür.</Empty>
          : state.error ? <Empty icon="alert" title="Eğilim alınamadı">{state.error}<br /><Btn size="sm" icon="refresh" onClick={() => setTick(tick + 1)}>Yeniden dene</Btn></Empty>
            : !valid.length ? <Empty icon="trend" title="Bu seçim için rapor yok">Başka bir yıl ya da dönem seçin.</Empty> : (
              <>
                <dl className="sx-facts"><div><dt>Son değer</dt><dd>{metric.fmt(valid[valid.length - 1].value)}</dd></div><div><dt>Ortalama</dt><dd>{metric.fmt(avg)}</dd></div><div><dt>Dönem değişimi</dt><dd><Delta v={span} /></dd></div><div><dt>Rapor</dt><dd>{valid.length} / {points.length}</dd></div></dl>
                <figure className="sx-cols" style={{ '--n': points.length }} aria-label={`${metric.label}, ${mode === 'year' ? 'yıllara' : year + ' yılı dönemlerine'} göre`}>
                  {points.map((p) => <div key={p.label} data-none={p.value == null ? '' : undefined} data-tip={p.value == null ? `${p.label}\nRapor yok` : `${p.label}\n${metric.fmt(p.value)} · ${day(p.date)}`}><span>{p.value == null ? '' : metric.short(p.value)}</span><i style={{ height: `${p.value == null || !max ? 0 : Math.max(1, (p.value / max) * 100)}%` }} /><small>{mode === 'month' ? p.label.slice(0, 3) : mode === 'quarter' ? p.label.slice(0, 2) : p.label}</small></div>)}
                </figure>
                <div className="sx-tablewrap"><table className="cd-table"><thead><tr><th>Dönem</th><th>Rapor tarihi</th><th data-num="">{metric.label}</th><th data-num="">Kayıt</th><th data-num="">Değişim</th></tr></thead>
                  <tbody>{points.map((p) => { const i = valid.indexOf(p), prev = i > 0 ? valid[i - 1].value : null; return <tr key={p.label} data-none={p.value == null ? '' : undefined}><td>{p.label}{p.isLatest && <small> · en güncel</small>}</td><td>{day(p.date)}</td><td data-num="">{p.value == null ? 'Rapor yok' : metric.fmt(p.value)}</td><td data-num="">{p.recordCount == null ? '—' : fN(p.recordCount)}</td><td data-num=""><Delta v={prev ? ((p.value - prev) / prev) * 100 : null} /></td></tr>; })}</tbody></table></div>
              </>
            )}
    </Drawer>
  );
}
