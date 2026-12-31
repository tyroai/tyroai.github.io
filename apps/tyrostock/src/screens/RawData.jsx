import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { fN } from '../lib/format';
import { notify } from '../lib/notify';
import { usePrefs } from '../lib/prefs';
import { useStock } from '../lib/store';
import { exportSheet } from '../lib/xlsx';
import { useColumns } from '../lib/useColumns';
import { Btn, ColumnNote, Empty, Info, Pager, SearchField } from '../components/ui';
import { hasWords, words } from '../lib/text';

const SUMS = { mserp_qty: (v) => `${fN(v)} kg`, mserp_amountmst: (v) => `₺${fN(v)}` };

const show = (v) => { const d = typeof v === 'string' && v.match(/^(\d{4})-(\d{2})-(\d{2})T00:00:00/); return d ? `${d[3]}.${d[2]}.${d[1]}` : String(v); };
const cellText = (v) => (typeof v === 'number' ? `${v} ${fN(v)}` : v == null ? '' : `${v} ${show(v)}`);

// HAM VERİLER: ERP'den gelen kayıtlar, dönüştürülmeden. Yalnız bu oturumda tutulur.
export function RawData() {
  const { erp, fetchErp, auth } = useStock(), { pageSize } = usePrefs();
  const [q, setQ] = useState(''), [page, setPage] = useState(0), dq = useDeferredValue(q), cols = useColumns('ham', erp.fields);
  const list = useMemo(() => { const w = words(dq); return w.length ? erp.raw.filter((r) => hasWords(erp.fields.map((f) => cellText(r[f])).join(' '), w)) : erp.raw; }, [erp.raw, erp.fields, dq]);
  const sums = useMemo(() => Object.fromEntries(Object.keys(SUMS).map((k) => [k, list.reduce((s, r) => s + (Number(r[k]) || 0), 0)])), [list]);
  useEffect(() => { setPage(0); }, [dq, erp.raw]);
  const pages = Math.ceil(list.length / pageSize);
  if (!erp.raw.length) {
    return <section className="cd-tablecard" data-fill="">{erp.loading ? <Empty icon="sync" title="ERP verisi çekiliyor">{erp.status}</Empty> : erp.error ? <Empty icon="alert" title="ERP verisi çekilemedi">{erp.error}<br /><Btn icon="refresh" onClick={fetchErp}>Yeniden dene</Btn></Empty>
      : <Empty icon="database" title="Bu oturumda ham kayıt çekilmedi">Ham kayıtlar tarayıcıda saklanmaz. ERP'den çekince alan adlarıyla burada listelenir.<br />{auth.account ? <Btn variant="primary" icon="refresh" onClick={fetchErp}>ERP'den çek</Btn> : <small>Çekmek için Microsoft hesabıyla giriş gerekir.</small>}</Empty>}</section>;
  }
  return (
    <section className="cd-tablecard" data-fill="" aria-label="Ham ERP kayıtları">
      <header className="cd-tablebar"><div><div className="tc-title"><h2>ERP kayıtları</h2><Info>Alan adları ERP'deki gibidir. Üstteki ortak filtre bu tabloya uygulanmaz.</Info></div><span role="status">{fN(list.length)}{list.length !== erp.raw.length && ` / ${fN(erp.raw.length)}`} kayıt, {erp.fields.length} alan</span></div>
        <div className="cd-tabletools"><SearchField value={q} onChange={setQ} placeholder="Kayıtlarda ara" /><Btn icon="xls" onClick={() => exportSheet({ file: 'erp_verileri.xlsx', sheet: 'ERP', aoa: [cols.order, ...erp.raw.map((r) => cols.order.map((f) => r[f] ?? ''))] }).then(() => notify('ok', `Excel dosyası indirildi: ${fN(erp.raw.length)} kayıt.`), (e) => notify('error', e.message))}>Excel</Btn></div></header>
      <div className="sx-tablewrap" data-grow=""><table className="cd-table er-table">
        <thead><tr {...cols.row}><th className="er-pick">#</th>{cols.order.map((f) => <th key={f} {...cols.th(f)} scope="col" tabIndex={0} data-num={SUMS[f] ? '' : undefined}>{f.replace('mserp_', '')}</th>)}</tr></thead>
        <tbody>{list.slice(page * pageSize, (page + 1) * pageSize).map((r, i) => <tr key={page * pageSize + i}><td className="er-pick">{fN(page * pageSize + i + 1)}</td>{cols.order.map((f) => { const v = r[f]; return <td key={f} data-num={SUMS[f] ? '' : undefined} data-zero={v == null || v === '' ? '' : undefined} title={typeof v === 'string' && v.length > 22 ? v : undefined}>{v == null || v === '' ? '–' : SUMS[f] ? <b>{fN(Number(v) || 0)}</b> : show(v)}</td>; })}</tr>)}{!list.length && <tr><td colSpan={erp.fields.length + 1} className="cd-none">Aramayla eşleşen kayıt yok</td></tr>}</tbody>
        <tfoot><tr><td className="er-pick">Σ</td>{cols.order.map((f) => <td key={f} data-num={SUMS[f] ? '' : undefined}>{SUMS[f] && <b>{SUMS[f](sums[f])}</b>}</td>)}</tr></tfoot>
      </table></div>
      <Pager page={page} pages={pages} total={list.length} size={pageSize} onPage={setPage}><ColumnNote cols={cols} /></Pager>
    </section>
  );
}
