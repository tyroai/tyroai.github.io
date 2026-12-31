import { useEffect, useMemo, useState } from 'react';
import { fN, pct } from '../lib/format';
import { notify } from '../lib/notify';
import { usePrefs } from '../lib/prefs';
import { NONE, dmy, held, summary, tree } from '../lib/status';
import { useStatus } from '../lib/statusStore';
import { exportSheet } from '../lib/xlsx';
import { Icon } from '../components/Icons';
import { StatusFrame } from '../components/StatusBits';
import { useColumns } from '../lib/useColumns';
import { Btn, ColumnNote, Meter, Pager, Seg, SortTh } from '../components/ui';

// STOK DURUM RAPORU: ERP'deki "Stok Durum Raporu (Anlık)" ekranının karşılığı. Kırılımlı ağaç ya da ERP'deki gibi düz liste.
export const StatusReport = () => <StatusFrame compare={false}><Report /></StatusFrame>;

export const num = (v) => { const r = Math.round(v); return r < 0 ? `−${fN(-r)}` : fN(r); };
const PRICE = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), UNIT = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const money = (v, type) => (type === 'unit' ? UNIT : PRICE).format(v).replace('-', '−');
const PRODUCT = ['pid', 'name', 'item'], DEPOT = ['did', 'depotName', 'depot'], BATCH = ['batch', 'batch'];
const LEVELS = { product: [PRODUCT, DEPOT, BATCH], depot: [['sid', 'siteName', 'site'], DEPOT, PRODUCT, BATCH], trader: [['trader', 'traderName', 'trader'], PRODUCT, BATCH], company: [['co', 'co'], PRODUCT, DEPOT, BATCH] };
const VIEWS = [['product', 'Ürün'], ['depot', 'Depo'], ['trader', 'Trader'], ['company', 'Şirket'], ['flat', 'Düz liste']];
// [alan, başlık, Excel genişliği, sayı türü]
const COLS = [
  ['co', 'Şirket', 8], ['item', 'Madde kodu', 12], ['name', 'Ürün adı', 34], ['q', 'Miktar', 16, 'qty'], ['unit', 'Birim', 7],
  ['vend', 'Satıcı hesabı', 12], ['vendName', 'Satıcı adı', 36], ['term', 'Teslimat koşulu', 26], ['mode', 'Teslimat şekli', 14], ['traderName', 'Trader adı', 20],
  ['color', 'Menşe', 8], ['pack', 'Ambalaj tipi', 14], ['size', 'Gümrük durumu', 14], ['siteName', 'Tesis adı', 26], ['depotName', 'Ambar adı', 30], ['batch', 'Parti', 22], ['proj', 'Proje', 14],
  ['freight', 'Tahmini Nakliye Birim Fiyatı (USD)', 18, 'usd'], ['insurance', 'Tahmini Sigorta Birim Fiyatı (USD)', 18, 'usd'],
  ['buy', 'Satınalma Birim Fiyat (şirket para birimi)', 18, 'unit'], ['buyR', 'Satınalma Birim Fiyat (raporlama para birimi)', 18, 'unit'], ['first', 'Grup içi satınalma birim fiyatı', 18, 'unit'], ['firstUnit', 'Grup içi fiyatın para birimi ve ölçüsü', 14],
  ['cost', 'Birim Maliyet (şirket para birimi)', 18, 'unit'], ['total', 'Toplam Maliyet (şirket para birimi)', 20, 'usd'], ['cur', 'Şirket para birimi', 10], ['costR', 'Birim Maliyet (raporlama para birimi)', 18, 'unit'], ['totalR', 'Toplam Maliyet (raporlama para birimi)', 20, 'usd'], ['curR', 'Raporlama para birimi', 10],
  ['mainName', 'Ana trader', 20], ['l3', 'Seviye 3', 16], ['l4', 'Seviye 4', 16], ['l5', 'Seviye 5', 16], ['site', 'Tesis kodu', 11], ['depot', 'Ambar kodu', 12], ['entry', 'Parti girişi', 12], ['ship', 'Gemi', 18], ['decl', 'Beyanname', 14],
];
const KEYS = COLS.map((c) => c[0]), COL = Object.fromEntries(COLS.map((c) => [c[0], c]));
const CODES = new Set(['co', 'item', 'vend', 'site', 'depot']);
const text = (r, k) => (k === 'entry' ? dmy(r.entry) : r[k] === NONE ? '' : k === 'vendName' && r.vendMore ? `${r.vendName} (+${r.vendMore} satıcı)` : r[k]);
const VENDORS = { wait: 'satıcılar okunuyor', fail: 'satıcı bilgisi alınamadı' }, PRICES = { wait: 'fiyatlar okunuyor', fail: 'fiyatların bir bölümü alınamadı' };

function Report() {
  const { rows: found, run, vendors, retryVendors, prices, retryPrices, extra } = useStatus(), { date, mali } = run.query, [by, setBy] = useState('product');
  const cols = useColumns('durum', KEYS), shown = useMemo(() => cols.order.map((k) => COL[k]), [cols.order]);   // Excel de ekrandaki kolon sırasıyla iner
  const rows = useMemo(() => found.filter(held), [found]), s = useMemo(() => summary(rows), [rows]);
  const waiting = vendors === 'wait' || prices === 'wait';
  const save = () => {
    const n = (v, z, d) => (v == null ? '' : { t: 'n', v: Math.round(v * d) / d, z }), cell = (r, [k, , , type]) => (type === 'qty' ? n(r[k], '#,##0.###', 1000) : type === 'unit' ? n(r[k], '#,##0.00##', 1e8) : type ? n(r[k], '#,##0.00', 100) : text(r, k));
    exportSheet({ file: `TYRO_StokDurumu_${date}.xlsx`, sheet: 'Stok Durumu', cols: shown.map((c) => c[2]), aoa: [shown.map((c) => c[1]), ...rows.map((r) => shown.map((c) => cell(r, c)))] }).then(() => notify('ok', 'Excel dosyası indirildi.'), (e) => notify('error', e.message));
  };
  return (
    <section className="cd-tablecard" data-fill="" aria-label="Stok durum raporu">
      <header className="cd-tablebar"><div><h2>{dmy(date)} stoğu</h2><span role="status">{num(s.q)} kg, {mali ? 'mali tarihe göre' : 'fiili tarihe göre'}{VENDORS[vendors] && `, ${VENDORS[vendors]}`}{PRICES[prices] && `, ${PRICES[prices]}`}</span></div><div className="cd-tabletools">{vendors === 'fail' && <Btn icon="refresh" onClick={retryVendors}>Satıcıları yeniden oku</Btn>}{prices === 'fail' && <Btn icon="refresh" onClick={retryPrices}>Fiyatları yeniden oku</Btn>}<Seg label="Kırılım" value={by} onChange={setBy} options={VIEWS} /><Btn icon="xls" disabled={waiting} title={waiting ? 'Satıcı ve fiyatlar okununca indirilebilir' : undefined} onClick={save}>Excel</Btn></div></header>
      {by === 'flat' ? <Flat rows={rows} cols={cols} shown={shown} pending={extra} /> : <Tree key={by} rows={rows} levels={LEVELS[by]} total={s} date={date} />}
    </section>
  );
}

const TREE = ['code', 'q', 'share', 'c'];
const SORTS = { n: (a, b) => a.n.localeCompare(b.n, 'tr'), q: (a, b) => a.q - b.q, c: (a, b) => a.c - b.c };
function Tree({ rows, levels, total, date }) {
  const [sort, setSort] = useState({ k: 'q', dir: -1 }), [open, setOpen] = useState(() => new Set()), cols = useColumns('durum-agac', TREE);
  const cmp = useMemo(() => (a, b) => SORTS[sort.k](a, b) * sort.dir, [sort]), roots = useMemo(() => tree(rows, levels, cmp), [rows, levels, cmp]);
  const list = useMemo(() => { const out = [], walk = (nodes, depth) => nodes.forEach((n) => { out.push({ ...n, depth }); if (open.has(n.id)) walk(tree(n.rows, n.rest, cmp, n.id), depth + 1); }); walk(roots, 0); return out; }, [roots, open, cmp]);
  const max = Math.max(...roots.map((r) => r.q), 1), flip = (id) => setOpen((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return (
    <>
      <div className="sx-tablewrap" data-grow=""><table className="cd-table st-table cx-pin">
        <thead><tr {...cols.row}><SortTh k="n" sort={sort} onSort={setSort}>Ad</SortTh>{cols.order.map((k) => ({
          code: <th key={k} {...cols.th(k)} scope="col" tabIndex={0}>Kod</th>, share: <th key={k} {...cols.th(k)} scope="col" tabIndex={0}>Pay</th>,
          q: <SortTh key={k} {...cols.th(k)} k="q" num sort={sort} onSort={setSort}>{dmy(date)}</SortTh>, c: <SortTh key={k} {...cols.th(k)} k="c" num sort={sort} onSort={setSort}>Satır</SortTh>,
        })[k])}</tr></thead>
        <tbody>{list.map((n) => {
          const leaf = !n.rest.length, r = n.rows[0], label = n.n === NONE || !n.n ? (leaf ? 'Partisiz' : 'Tanımsız') : n.n, note = leaf ? [r.entry && `giriş ${dmy(r.entry)}`, r.ship, r.color, r.proj].filter(Boolean).join(' · ') : '';
          return <tr key={n.id} data-depth={n.depth}><th scope="row" style={{ '--d': n.depth }}>{leaf ? <span className="st-leaf">{label}{note && <small>{note}</small>}</span> : <button type="button" aria-expanded={open.has(n.id)} onClick={() => flip(n.id)}><Icon name="right" size={14} w={2} /><span title={label}>{label}</span></button>}</th>{cols.order.map((k) => ({
            code: <td key={k} data-code="">{n.code}</td>,
            q: <td key={k} data-num=""><b data-neg={n.q < -0.0005 ? '' : undefined}>{num(n.q)}</b>{n.unit && <small>{n.unit}</small>}</td>,
            share: <td key={k} className="st-share">{n.depth === 0 && !n.unit && <><Meter v={Math.max(0, n.q)} max={max} /><small>{total.q > 0 ? pct((n.q / total.q) * 100).replace('%-', '−%') : ''}</small></>}</td>,
            c: <td key={k} data-num="">{fN(n.c)}</td>,
          })[k])}</tr>;
        })}</tbody>
        <tfoot><tr><th scope="row">Toplam</th>{cols.order.map((k) => (k === 'q' ? <td key={k} data-num="">{num(total.q)}</td> : k === 'c' ? <td key={k} data-num="">{fN(total.lines)}</td> : <td key={k} />))}</tr></tfoot>
      </table></div>
      <div className="tc-pager"><small>{fN(roots.length)} kayıt, miktarlar kg. Satırı açınca alt kırılımı görünür.</small><ColumnNote cols={cols} />{open.size > 0 && <Btn size="sm" onClick={() => setOpen(new Set())}>Hepsini kapat</Btn>}</div>
    </>
  );
}

// Sonradan okunan kolonlar: bilgi gelene kadar hücrede "…" durur
const LATER = Object.fromEntries(Object.entries({ vend: ['vend', 'vendName', 'term', 'mode'], price: ['buy', 'buyR', 'cost', 'costR', 'total', 'totalR', 'cur', 'curR'], first: ['first', 'firstUnit'] }).flatMap(([kind, keys]) => keys.map((k) => [k, kind])));
const NO_VALUE = new Set([null, undefined, '']);
function Flat({ rows, cols, shown, pending }) {
  const { pageSize } = usePrefs(), [sort, setSort] = useState({ k: 'q', dir: -1 }), [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [rows]);
  // Boş değer yönü ne olursa olsun sonda kalır
  const list = useMemo(() => { const v = (r) => (r[sort.k] === NONE || r[sort.k] === '' ? null : r[sort.k]); return [...rows].sort((a, b) => { const x = v(a), y = v(b); if (x == null || y == null) return (x == null) - (y == null); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'tr')) * sort.dir; }); }, [rows, sort]);
  const later = (r, k) => (pending[LATER[k]] === 'wait' && NO_VALUE.has(r[k]) ? '…' : '');
  const pages = Math.ceil(list.length / pageSize), at = Math.min(page, Math.max(0, pages - 1));
  return (
    <>
      <div className="sx-tablewrap" data-grow=""><table className="cd-table cx-pin">
        <thead><tr {...cols.row}>{shown.map(([k, l, , type]) => <SortTh key={k} {...cols.th(k)} k={k} num={Boolean(type)} sort={sort} onSort={(s) => { setSort(s); setPage(0); }}>{l}</SortTh>)}</tr></thead>
        <tbody>{list.slice(at * pageSize, (at + 1) * pageSize).map((r, i) => <tr key={`${at}-${i}`}>{shown.map(([k, , , type]) => (type ? <td key={k} data-num="">{type === 'qty' ? <b data-neg={r.q < 0 ? '' : undefined}>{num(r.q)}</b> : r[k] == null ? later(r, k) : money(r[k], type)}</td> : <td key={k} data-code={CODES.has(k) ? '' : undefined}>{later(r, k) || text(r, k)}</td>))}</tr>)}</tbody>
      </table></div>
      <Pager page={at} pages={pages} total={list.length} size={pageSize} onPage={setPage}><ColumnNote cols={cols} /></Pager>
    </>
  );
}
