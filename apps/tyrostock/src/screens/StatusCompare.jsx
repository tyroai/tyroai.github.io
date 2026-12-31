import { useMemo, useState } from 'react';
import { fN, fmtTon } from '../lib/format';
import { notify } from '../lib/notify';
import { NONE, byMove, dmy, groupBy, summary } from '../lib/status';
import { useStatus } from '../lib/statusStore';
import { exportSheet } from '../lib/xlsx';
import { Growth, ShiftBar, StatusFrame, signed, ton } from '../components/StatusBits';
import { useColumns } from '../lib/useColumns';
import { Btn, ColumnNote, Info, Seg, SortTh } from '../components/ui';
import { num } from './StatusReport';

// TARİH KARŞILAŞTIRMA: iki gün arasında stok nereden nereye geldi. Başlangıç + artan − azalan = bitiş.
export const StatusCompare = () => <StatusFrame><Compare /></StatusFrame>;
const DIMS = [['name', 'Ürün'], ['l3', 'Kategori'], ['siteName', 'Tesis'], ['depotName', 'Depo'], ['traderName', 'Trader'], ['co', 'Şirket']];
const KINDS = [['all', 'Hepsi'], ['up', 'Artan'], ['dn', 'Azalan'], ['new', 'Yeni gelen'], ['out', 'Tükenen']];
const live = (v) => Math.abs(v) >= 0.5;
const kindOk = { all: () => true, up: (x) => x.d > 0, dn: (x) => x.d < 0, new: (x) => !live(x.q0) && live(x.q), out: (x) => live(x.q0) && !live(x.q) };
const KEYS = ['q0', 'q', 'd', 'a', 'pct'], SHEET = new Set(['q0', 'q', 'd']);
const VAL = { n: (x) => x.n, q0: (x) => x.q0, q: (x) => x.q, d: (x) => x.d, a: (x) => Math.abs(x.d) };

function Compare() {
  const { rows, run, toggle, view } = useStatus(), { date, compare } = run.query, [by, setBy] = useState('name'), [kind, setKind] = useState('all'), [sort, setSort] = useState({ k: 'a', dir: -1 }), cols = useColumns('karsilastirma', KEYS);
  const s = useMemo(() => summary(rows), [rows]), all = useMemo(() => groupBy(rows, by).filter((x) => live(x.q) || live(x.q0)).sort(byMove), [rows, by]), max = Math.max(...all.map((x) => Math.abs(x.d)), 0);
  const list = useMemo(() => { const v = VAL[sort.k]; return all.filter(kindOk[kind]).sort((a, b) => (sort.k === 'n' ? v(a).localeCompare(v(b), 'tr') : v(a) - v(b)) * sort.dir); }, [all, kind, sort]);
  const t = list.reduce((o, x) => ({ q: o.q + x.q, q0: o.q0 + x.q0, d: o.d + x.d }), { q: 0, q0: 0, d: 0 }), what = DIMS.find((d) => d[0] === by)[1];
  const save = () => { const n = (v) => ({ t: 'n', v: Math.round(v), z: '#,##0' }), out = cols.order.filter((k) => SHEET.has(k)), head = { q0: `${dmy(compare)} (kg)`, q: `${dmy(date)} (kg)`, d: 'Değişim (kg)' }; exportSheet({ file: `TYRO_StokKarsilastirma_${compare}_${date}.xlsx`, sheet: 'Karşılaştırma', cols: [40, 18, 18, 18], aoa: [[what, ...out.map((k) => head[k])], ...list.map((x) => [x.n === NONE ? 'Tanımsız' : x.n, ...out.map((k) => n(x[k]))]), ['TOPLAM', ...out.map((k) => n(t[k]))]] }).then(() => notify('ok', 'Excel dosyası indirildi.'), (e) => notify('error', e.message)); };
  const cells = [[`${dmy(compare)} stoğu`, ton(s.q0, fmtTon), `${fN(s.items0)} ürün`], ['Artan ürünler', signed(s.up, fmtTon), 'ürün toplamında', 'Bir ürünün depolar arasında yer değiştirmesi artış ya da azalış sayılmaz.'], ['Azalan ürünler', signed(s.dn, fmtTon), 'ürün toplamında'], [`${dmy(date)} stoğu`, ton(s.q, fmtTon), `${fN(s.items)} ürün`], ['Net değişim', signed(s.q - s.q0, fmtTon), <Growth key="g" o={s} tone />]];
  return (
    <>
      <section className="cd-sum cd-strip" aria-label="Özet"><dl>{cells.map(([l, v, n, tip]) => <div key={l}><dt>{l}{tip && <Info>{tip}</Info>}</dt><dd><b>{v}</b><small>{n}</small></dd></div>)}</dl></section>
      <section className="cd-tablecard st-compare" data-fill="" aria-label="Karşılaştırma">
        <header className="cd-tablebar"><div><h2>{what} bazında değişim</h2><span role="status">{fN(list.length)} kayıt</span></div><div className="cd-tabletools"><Seg label="Kırılım" value={by} onChange={setBy} options={DIMS} /><Seg label="Değişim türü" value={kind} onChange={setKind} options={KINDS} /><Btn icon="xls" disabled={!list.length} onClick={save}>Excel</Btn></div></header>
        <div className="sx-tablewrap" data-grow=""><table className="cd-table st-table cx-pin">
          <thead><tr {...cols.row}><SortTh k="n" sort={sort} onSort={setSort}>{what}</SortTh>{cols.order.map((k) => ({
            q0: <SortTh key={k} {...cols.th(k)} k="q0" num sort={sort} onSort={setSort}>{dmy(compare)}</SortTh>,
            q: <SortTh key={k} {...cols.th(k)} k="q" num sort={sort} onSort={setSort}>{dmy(date)}</SortTh>,
            d: <SortTh key={k} {...cols.th(k)} k="d" num sort={sort} onSort={setSort}>Değişim</SortTh>,
            a: <SortTh key={k} {...cols.th(k)} k="a" sort={sort} onSort={(x) => setSort(sort.k === 'a' ? x : { k: 'a', dir: -1 })}>Büyüklük</SortTh>,
            pct: <th key={k} {...cols.th(k)} scope="col" tabIndex={0} data-num="">Oran</th>,
          })[k])}</tr></thead>
          <tbody>{list.map((x) => <tr key={x.k} data-on={view.f[by] === x.k ? '' : undefined}><th scope="row"><button type="button" className="st-pick" aria-pressed={view.f[by] === x.k} title="Filtrele" onClick={() => toggle(by, x.k)}><span>{x.n === NONE ? 'Tanımsız' : x.n}</span></button></th>{cols.order.map((k) => ({
            q0: <td key={k} data-num="" data-zero={!live(x.q0) ? '' : undefined}>{num(x.q0)}</td>,
            q: <td key={k} data-num="" data-zero={!live(x.q) ? '' : undefined}><b>{num(x.q)}</b></td>,
            d: <td key={k} data-num="">{x.d > 0.5 ? '+' : ''}{num(x.d)}</td>,
            a: <td key={k} className="st-bar"><ShiftBar d={x.d} max={max} /></td>,
            pct: <td key={k} data-num="">{kindOk.out(x) ? <span className="sx-delta" data-way="dn">tükendi</span> : <Growth o={x} tone />}</td>,
          })[k])}</tr>)}{!list.length && <tr><td colSpan={6} className="cd-none">Bu türde değişim yok</td></tr>}</tbody>
          <tfoot><tr><th scope="row">Toplam</th>{cols.order.map((k) => <td key={k} data-num="">{{ q0: num(t.q0), q: num(t.q), d: `${t.d > 0.5 ? '+' : ''}${num(t.d)}`, pct: <Growth o={t} tone /> }[k]}</td>)}</tr></tfoot>
        </table></div>
        <div className="tc-pager"><small>Miktarlar kg. Bir ada basınca üç ekran da o seçime iner.</small><ColumnNote cols={cols} /></div>
      </section>
    </>
  );
}
