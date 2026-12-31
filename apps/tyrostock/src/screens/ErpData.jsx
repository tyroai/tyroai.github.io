import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { BANDS } from '../lib/aging';
import { fN } from '../lib/format';
import { notify } from '../lib/notify';
import { usePrefs } from '../lib/prefs';
import { HDR, NC } from '../lib/stock';
import { useStock } from '../lib/store';
import { exportSheet, today } from '../lib/xlsx';
import { Icon } from '../components/Icons';
import { useColumns } from '../lib/useColumns';
import { Age, Btn, Check, ColumnNote, Drawer, Empty, IconBtn, Pager, SearchField, SortTh } from '../components/ui';
import { hasWords, words } from '../lib/text';
import { searchCells } from '../lib/filters';

// Kolonlar: HDR'deki sıra numarası ya da fiyatların yanındaki iki toplam. Excel içe aktarma kolon yerine baktığı için dosya her zaman HDR sırasıyla iner
const SUM = { tl: ['Toplam Fiyat (Yerel)', '₺', 24, 1], usd: ['Toplam Fiyat (Raporlama)', '$', 25, 2] };
const KEYS = HDR.flatMap((h, i) => (i === 25 ? [h, 'tl', 'usd'] : [h])), AT = Object.fromEntries(HDR.map((h, i) => [h, i]));
const INIT = { madde: '', urun: '', qMin: '', qMax: '', dMin: '', dMax: '', risk: '' };
function narrow(rows, f, q) {
  const band = BANDS.find((b) => b.k === f.risk), madde = words(f.madde), urun = words(f.urun);
  return searchCells(rows, q).filter((r) => hasWords(r[2], madde) && hasWords(r[3], urun) && (f.qMin === '' || r[8] >= Number(f.qMin)) && (f.qMax === '' || r[8] <= Number(f.qMax)) && (f.dMin === '' || r[27] >= Number(f.dMin)) && (f.dMax === '' || r[27] <= Number(f.dMax)) && (!band || (r[27] >= band.min && r[27] < band.max)));
}

function EditRow({ row, onSave, onClose }) {
  const [v, setV] = useState(row.slice(0, 9));
  const save = (e) => { e.preventDefault(); onSave([...v.map((x, i) => (NC.has(i) ? Number(x) || 0 : x)), ...row.slice(9)]); };
  return (
    <Drawer title="Satırı düzenle" sub="Değişiklik yalnız bu tarayıcıdaki kopyayı etkiler; ERP'ye yazılmaz." onClose={onClose} foot={<><Btn onClick={onClose}>Vazgeç</Btn><Btn variant="primary" type="submit" form="edit-row">Kaydet</Btn></>}>
      <form id="edit-row" className="sx-form" onSubmit={save}>{HDR.slice(0, 9).map((h, i) => <label key={h} className="tc-lab">{h}<span className="tc-field"><input data-autofocus={i === 0 ? '' : undefined} type={NC.has(i) ? 'number' : 'text'} step="any" value={v[i]} onChange={(e) => setV(v.map((x, j) => (j === i ? e.target.value : x)))} /></span></label>)}</form>
    </Drawer>
  );
}

// ERP VERİLER: stok satırlarının tamamı. Üstteki ortak filtre de uygulanır; buradaki ek filtre yalnız bu tabloyu daraltır.
export function ErpData() {
  const { rows, setRows, rawRows, importFile } = useStock(), { pageSize } = usePrefs();
  const [q, setQ] = useState(''), [f, setF] = useState(INIT), [more, setMore] = useState(false), [sort, setSort] = useState({ k: 27, dir: -1 }), [page, setPage] = useState(0), [picked, setPicked] = useState(new Set()), [edit, setEdit] = useState(null), [ask, setAsk] = useState(false), cols = useColumns('erp', KEYS), lead = cols.order.find((k) => !SUM[k] && !NC.has(AT[k]));
  const file = useRef(null), dq = useDeferredValue(q), n = Object.values(f).filter((x) => x !== '').length;
  const list = useMemo(() => narrow(rawRows, f, dq), [rawRows, f, dq]);
  const sorted = useMemo(() => [...list].sort((a, b) => { const x = a[sort.k], y = b[sort.k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'tr')) * sort.dir; }), [list, sort]);
  const sum = useMemo(() => list.reduce((s, r) => { s[0] += r[8]; s[1] += r[8] * r[24]; s[2] += r[8] * r[25]; return s; }, [0, 0, 0]), [list]);
  useEffect(() => { setPage(0); }, [dq, f, sort, rawRows]);
  useEffect(() => { setPicked((p) => (p.size ? new Set([...p].filter((r) => rows.includes(r))) : p)); setAsk(false); }, [rows]);
  const pages = Math.ceil(sorted.length / pageSize), shown = sorted.slice(page * pageSize, (page + 1) * pageSize);
  const toggle = (r, on) => { const s = new Set(picked); if (on) s.add(r); else s.delete(r); setPicked(s); setAsk(false); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const cell = (r, i) => { const v = r[i]; if (i === 27) return <Age d={v} unit="" />; if (i === 24) return `₺${v}`; if (i === 25) return `$${v}`; return typeof v === 'number' ? fN(v) : v || '–'; };
  const range = (l, a, b) => <div className="tc-lab"><span>{l}</span><span className="sx-range"><span className="tc-field"><input type="number" aria-label={`${l}, en az`} placeholder="En az" value={f[a]} onChange={set(a)} /></span><span className="tc-field"><input type="number" aria-label={`${l}, en çok`} placeholder="En çok" value={f[b]} onChange={set(b)} /></span></span></div>;
  return (
    <section className="cd-tablecard" data-fill="" aria-label="Rapor satırları">
      <header className="cd-tablebar">
        <div><h2>Rapor satırları</h2><span role="status">{fN(list.length)}{list.length !== rows.length && ` / ${fN(rows.length)}`} satır</span></div>
        <div className="cd-tabletools">
          {picked.size > 0 && (ask ? <><span className="sx-ask">{fN(picked.size)} satır bu tarayıcıdan silinsin mi?</span><Btn onClick={() => setAsk(false)}>Vazgeç</Btn><Btn variant="danger" icon="trash" onClick={() => { setRows((p) => p.filter((r) => !picked.has(r))); notify('ok', `${fN(picked.size)} satır silindi. ERP'deki veri değişmedi.`); setPicked(new Set()); }}>Sil</Btn></> : <Btn variant="danger" icon="trash" onClick={() => setAsk(true)}>Sil ({fN(picked.size)})</Btn>)}
          <SearchField value={q} onChange={setQ} placeholder="Satırlarda ara" />
          <Btn icon="filter" active={n > 0} aria-expanded={more} onClick={() => setMore(!more)}>Satır filtresi{n > 0 && <em className="tc-num">{n}</em>}</Btn>
          <Btn icon="upload" onClick={() => file.current.click()}>İçe aktar</Btn><input ref={file} type="file" accept=".xlsx,.xls" hidden onChange={(e) => { importFile(e.target.files[0]); e.target.value = ''; }} />
          <Btn icon="xls" disabled={!rows.length} onClick={() => exportSheet({ file: `TYRO_RaporSatirlari_${today()}.xlsx`, sheet: 'Rapor', aoa: [HDR, ...rows] }).then(() => notify('ok', `Excel dosyası indirildi: ${fN(rows.length)} satır.`), (e) => notify('error', e.message))}>Excel</Btn>
        </div>
      </header>
      {more && <div className="sx-morefilter"><label className="tc-lab">Madde kodu<span className="tc-field"><input value={f.madde} placeholder="Kod içerir" onChange={set('madde')} /></span></label><label className="tc-lab">Ürün adı<span className="tc-field"><input value={f.urun} placeholder="Ad içerir" onChange={set('urun')} /></span></label>{range('Miktar (kg)', 'qMin', 'qMax')}{range('Yaş (gün)', 'dMin', 'dMax')}<label className="tc-lab">Risk<span className="tc-field tc-select"><select value={f.risk} onChange={set('risk')}><option value="">Hepsi</option>{BANDS.map((b) => <option key={b.k} value={b.k}>{b.l} ({b.r})</option>)}</select><Icon name="down" size={15} /></span></label>{n > 0 && <Btn onClick={() => setF(INIT)}>Temizle</Btn>}</div>}
      {!list.length ? <Empty icon="table" title="Eşleşen satır yok">Aramayı ya da filtreyi gevşetin.</Empty> : (
        <div className="sx-tablewrap" data-grow=""><table className="cd-table er-table">
          <thead><tr {...cols.row}><th className="er-pick"><Check label="Bütün satırları seç" checked={picked.size > 0 && list.every((r) => picked.has(r))} onChange={(on) => { setPicked(on ? new Set(list) : new Set()); setAsk(false); }} /></th>{cols.order.map((k) => (SUM[k] ? <th key={k} {...cols.th(k)} scope="col" tabIndex={0} data-num="">{SUM[k][0]}</th> : <SortTh key={k} {...cols.th(k)} k={AT[k]} num={NC.has(AT[k])} sort={sort} onSort={setSort}>{k}</SortTh>))}<th className="er-edit"><span className="tc-sr-only">Düzenle</span></th></tr></thead>
          <tbody>{shown.map((r, x) => <tr key={page * pageSize + x} data-on={picked.has(r) ? '' : undefined}><td className="er-pick"><Check label={`${r[3]} satırını seç`} checked={picked.has(r)} onChange={(on) => toggle(r, on)} /></td>{cols.order.map((k) => { if (SUM[k]) return <td key={k} data-num="">{SUM[k][1]}{fN(r[8] * r[SUM[k][2]])}</td>; const i = AT[k]; return <td key={k} data-num={NC.has(i) ? '' : undefined} title={typeof r[i] === 'string' && r[i].length > 22 ? r[i] : undefined}>{i === 8 ? <b>{fN(r[8])}</b> : cell(r, i)}</td>; })}<td className="er-edit"><IconBtn icon="edit" size={15} label="Satırı düzenle" onClick={() => setEdit(r)} /></td></tr>)}</tbody>
          <tfoot><tr><td className="er-pick" />{cols.order.map((k) => <td key={k} data-num={SUM[k] || NC.has(AT[k]) ? '' : undefined}>{SUM[k] ? <b>{SUM[k][1]}{fN(sum[SUM[k][3]])}</b> : k === lead ? <b>Toplam</b> : AT[k] === 8 ? <b>{fN(sum[0])}</b> : ''}</td>)}<td className="er-edit" /></tr></tfoot>
        </table></div>
      )}
      <Pager page={page} pages={pages} total={sorted.length} size={pageSize} onPage={setPage}><ColumnNote cols={cols} /></Pager>
      {edit && <EditRow row={edit} onClose={() => setEdit(null)} onSave={(next) => { setRows((p) => p.map((r) => (r === edit ? next : r))); setEdit(null); notify('ok', 'Satır bu tarayıcıda güncellendi.'); }} />}
    </section>
  );
}
