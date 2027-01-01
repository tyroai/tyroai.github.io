import { MEASURE } from '../demoSets';
import { useMemo, useState } from 'react';
import { BK } from '../lib/aging';
import { TABS, breakdownPdf, breakdownXlsx, pivotOf, sortPivot, totalsOf } from '../lib/breakdown';
import { fN, pct } from '../lib/format';
import { notify } from '../lib/notify';
import { drillTab, sectionOf } from '../lib/drill';
import { useStock } from '../lib/store';
import { useColumns } from '../lib/useColumns';
import { Age, AgingBar, AgingLegend, Btn, Card, ColumnNote, SearchField, Seg, SortTh } from '../components/ui';
import { hasWords, words } from '../lib/text';

const BAND = Object.fromEntries(BK.map((b) => [b.k, b])), KEYS = ['total', 'totalVal', 'avg', ...BK.map((b) => b.k), 'bar', 'share'], HEAD = { total: `Miktar (${MEASURE.word})`, totalVal: 'Değer', avg: 'Ort. yaş' };
export function Breakdown() {
  const { gRows, D, filterCount, query } = useStock();
  const [id, setId] = useState(() => sectionOf(TABS.map((t) => t.id), 'grp')), [sort, setSort] = useState({ k: 'total', dir: -1 }), [q, setQ] = useState(''), cols = useColumns('kirilim', KEYS);
  const tab = TABS.find((t) => t.id === id);
  const all = useMemo(() => pivotOf(gRows, tab), [gRows, tab]);
  const pv = useMemo(() => { const w = words(q); return sortPivot(w.length ? all.filter((r) => hasWords(`${r.n} ${r.code || ''}`, w)) : all, sort); }, [all, sort, q]);
  const t = useMemo(() => ({ ...totalsOf(pv), ...(pv.length === all.length && { avg: D.s.avgAge }) }), [pv, all, D]), top = [...pv].sort((a, b) => b.total - a.total).slice(0, 10), max = top[0]?.total || 1;
  const share = (v) => (t.total > 0 ? (v / t.total) * 100 : 0);
  const cell = {
    total: (r) => <b>{fN(r.total)}</b>, totalVal: (r) => `$${fN(r.totalVal)}`, avg: (r) => <Age d={r.avg} />, share: (r) => pct(share(r.total)),
    bar: (r) => <AgingBar thin ag={r.ag} total={r.total} unit={(v) => `${fN(v)} ${MEASURE.word}`} />,
  };
  const band = (r, k, foot) => (r.ag[k] ? <>{fN(r.ag[k])}{!foot && <small>{pct((r.ag[k] / r.total) * 100, 0)}</small>}</> : '–');
  const cells = (r, foot) => cols.order.map((k) => <td key={k} className={k === 'bar' ? 'bd-bar' : undefined} data-num={k === 'bar' ? undefined : ''} data-zero={BAND[k] && !r.ag[k] ? '' : undefined}>{cell[k] ? cell[k](r) : band(r, k, foot)}</td>);
  const scope = [filterCount && `${filterCount} filtre`, query.trim() && `arama: ${query.trim()}`].filter(Boolean).join(', ');
  return (
    <>
      <div className="sx-tools bd-tabs"><Seg label="Kırılım" value={id} onChange={(x) => { setId(x); setQ(''); }} options={TABS.map((x) => [x.id, x.l])} /></div>
      <section className="cd-tablecard" aria-label={`${tab.l} kırılımı`}>
        <header className="cd-tablebar"><div><h2>{tab.l} kırılımı</h2><span role="status">{fN(pv.length)} kayıt{pv.length !== all.length && ` / ${fN(all.length)}`}</span></div>
          <div className="cd-tabletools"><SearchField value={q} onChange={setQ} placeholder={`${tab.l} ara`} /><Btn icon="xls" disabled={!pv.length} onClick={() => breakdownXlsx(tab, pv, t, cols.order).then(() => notify('ok', 'Excel dosyası indirildi.'), (e) => notify('error', e.message))}>Excel</Btn><Btn icon="pdf" disabled={!pv.length} onClick={() => { if (!breakdownPdf(tab, pv, t, scope)) notify('warn', 'Tarayıcı yazdırma penceresini engelledi. Bu site için açılır pencereye izin verin.'); }}>PDF</Btn></div></header>
        <div className="sx-tablewrap" data-tall=""><table className="cd-table bd-table">
          <thead><tr {...cols.row}><SortTh k="n" sort={sort} onSort={setSort}>{tab.l}</SortTh>{cols.order.map((k) => (k === 'bar' ? <th key={k} {...cols.th(k)} scope="col" tabIndex={0}>Dağılım</th> : k === 'share' ? <th key={k} {...cols.th(k)} scope="col" tabIndex={0} data-num="">Pay</th> : <SortTh key={k} {...cols.th(k)} num k={k} sort={sort} onSort={setSort}>{BAND[k] && <i className="sx-dot" style={{ background: BAND[k].c }} />}{HEAD[k] || k}</SortTh>))}</tr></thead>
          <tbody>{pv.map((r) => <tr key={r.n} data-go="" onClick={() => drillTab(id, r.n)}><th scope="row" title={r.code && r.code !== r.n ? `${r.n} · kod ${r.code}` : r.n}><button type="button"><span>{r.n}</span></button></th>{cells(r)}</tr>)}</tbody>
          <tfoot><tr><th scope="row">Toplam</th>{cells(t, true)}</tr></tfoot>
        </table></div>
        <div className="tc-pager"><small>Yüzdeler satırın kendi toplamına göredir.</small><ColumnNote cols={cols} /></div>
      </section>
      <Card title={`İlk ${top.length}`} note="miktara göre, yaş dağılımıyla"><ol className="bd-top">{top.map((r) => <li key={r.n} data-go="" onClick={() => drillTab(id, r.n)}><b title={r.n}><button type="button">{r.n}</button></b><div><span style={{ width: `${Math.max(1, (r.total / max) * 100)}%` }}><AgingBar ag={r.ag} total={r.total} /></span></div><span className="num">{fN(r.total)} {MEASURE.word}</span><span className="num">{pct(share(r.total))}</span><Age d={r.avg} /></li>)}</ol><AgingLegend /></Card>
    </>
  );
}
