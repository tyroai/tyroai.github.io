import { MEASURE } from '../demoSets';
import { useMemo, useState } from 'react';
import { fN } from '../lib/format';
import { notify } from '../lib/notify';
import { drill } from '../lib/drill';
import { useStock } from '../lib/store';
import { exportSheet, today } from '../lib/xlsx';
import { usePrefs } from '../lib/prefs';
import { useColumns } from '../lib/useColumns';
import { Btn, ColumnNote, Pager, SearchField, SortTh } from '../components/ui';
import { hasWords, words } from '../lib/text';

const COLS = { sk: ['Şirket Kodu', 14], sn: ['Şirket Adı', 34], tk: ['Tesis Kodu', 12], tn: ['Tesis Adı', 36], ak: ['Ambar Kodu', 12], an: ['Ambar Adı', 32], q: [`Toplam Miktar (${MEASURE.word})`, 20, '#,##0'], v: ['Toplam Değer ($)', 20, '"$"#,##0'] }, KEYS = Object.keys(COLS), CODES = new Set(['sk', 'tk', 'ak']);

export function StockReport() {
  const { gRows } = useStock(), { pageSize } = usePrefs();
  const [q, setQ] = useState(''), [sort, setSort] = useState({ k: 'q', dir: -1 }), [page, setPage] = useState(0), cols = useColumns('stok-raporu', KEYS), lead = cols.order.find((k) => !COLS[k][2]);
  const all = useMemo(() => {
    const m = new Map();
    gRows.forEach((r) => { const g = { sk: String(r[0] || ''), sn: String(r[1] || r[0] || ''), tk: String(r[9] || ''), tn: String(r[10] || ''), ak: String(r[11] || ''), an: String(r[12] || '') }, key = Object.values(g).join('|'), o = m.get(key) || { ...g, key, q: 0, v: 0 }; o.q += Number(r[8]) || 0; o.v += (Number(r[8]) || 0) * (Number(r[25]) || 0); m.set(key, o); });
    return [...m.values()];
  }, [gRows]);
  const list = useMemo(() => { const w = words(q), l = w.length ? all.filter((g) => hasWords([g.sk, g.sn, g.tk, g.tn, g.ak, g.an].join(' '), w)) : [...all]; return l.sort((a, b) => (typeof a[sort.k] === 'number' ? a[sort.k] - b[sort.k] : a[sort.k].localeCompare(b[sort.k], 'tr')) * sort.dir); }, [all, q, sort]);
  const tq = list.reduce((s, g) => s + g.q, 0), tv = list.reduce((s, g) => s + g.v, 0), pages = Math.ceil(list.length / pageSize), at = Math.min(page, Math.max(0, pages - 1));
  const save = () => { const line = (g) => cols.order.map((k) => (COLS[k][2] ? { t: 'n', v: Math.round(g[k]), z: COLS[k][2] } : g[k] || '')); return exportSheet({ file: `TYRO_StokRaporu_${today()}.xlsx`, sheet: 'Stok Raporu', cols: cols.order.map((k) => COLS[k][1]), aoa: [cols.order.map((k) => COLS[k][0]), ...list.map(line), line({ [lead]: 'TOPLAM', q: tq, v: tv })] }).then(() => notify('ok', 'Excel dosyası indirildi.'), (e) => notify('error', e.message)); };
  return (
    <section className="cd-tablecard" data-fill="" aria-label="Stok raporu">
      <header className="cd-tablebar"><div><h2>Şirket, tesis ve ambar</h2><span role="status">{fN(list.length)} kayıt{list.length !== all.length && ` / ${fN(all.length)}`}</span></div><div className="cd-tabletools"><SearchField value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="Raporda ara" /><Btn icon="xls" disabled={!list.length} onClick={save}>Excel</Btn></div></header>
      <div className="sx-tablewrap" data-grow=""><table className="cd-table cx-pin">
        <thead><tr {...cols.row}>{cols.order.map((k) => <SortTh key={k} {...cols.th(k)} k={k} num={Boolean(COLS[k][2])} sort={sort} onSort={(s) => { setSort(s); setPage(0); }}>{COLS[k][0]}</SortTh>)}</tr></thead>
        <tbody>{list.slice(at * pageSize, (at + 1) * pageSize).map((g) => <tr key={g.key} data-go="" onClick={() => drill({ type: 'facility', id: g.tk })}>{cols.order.map((k) => (k === 'q' ? <td key={k} data-num=""><b>{fN(g.q)}</b></td> : k === 'v' ? <td key={k} data-num="">${fN(g.v)}</td> : <td key={k} data-code={CODES.has(k) ? '' : undefined}>{k === 'tn' ? <button type="button">{g[k]}</button> : g[k]}</td>))}</tr>)}{!list.length && <tr><td colSpan={8} className="cd-none">Aramayla eşleşen kayıt yok</td></tr>}</tbody>
        <tfoot><tr>{cols.order.map((k) => (k === 'q' ? <td key={k} data-num=""><b>{fN(tq)}</b></td> : k === 'v' ? <td key={k} data-num=""><b>${fN(tv)}</b></td> : <td key={k}>{k === lead ? 'Toplam' : ''}</td>))}</tr></tfoot>
      </table></div>
      <Pager page={at} pages={pages} total={list.length} size={pageSize} onPage={setPage}><ColumnNote cols={cols} /></Pager>
    </section>
  );
}
