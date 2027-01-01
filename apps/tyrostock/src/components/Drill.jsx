// Ayrıntı çekmecesi (`lib/drill.js`): ürün, tesis, şirket, yaş, risk ve eritme listesi. Her satır bir sonrakine iner, alttaki düğme seçimi bütün sayfalara uygular.
import { useMemo, useState } from 'react';
import { toast } from '@tyro/ui/Toast.jsx';
import { MEASURE } from '../demoSets';
import { groupRows } from '../lib/analysis';
import { BANDS, FACILITY_TYPES, bucketOf } from '../lib/aging';
import { drill, drillBack, drillClose, goTo, useDrill } from '../lib/drill';
import { FILTERS } from '../lib/filters';
import { fN, fmt, fmtTon, pct } from '../lib/format';
import { addMelt, dropMelt, oldProducts, useMelt } from '../lib/melt';
import { NEAR, nearLots } from '../lib/sights';
import { useStock } from '../lib/store';
import { exportSheet, today } from '../lib/xlsx';
import { Facts, Line } from '../screens/Risk';
import { Age, AgingBar, Btn, Drawer, Empty, IconBtn, Seg } from './ui';

const usd = (v) => `$${fmt(v)}`, byQty = (a, b) => b.q - a.q, byVal = (a, b) => b.v - a.v;
const GET = Object.fromEntries(FILTERS.map((f) => [f.k, f])), BLANK = new Set(['Diğer', '(Atanmamış)']);
const isOf = (k, name) => (k === 'site' ? (r) => r[9] === name : BLANK.has(name) ? (r) => [name, ''].includes(GET[k].get(r)) : (r) => GET[k].get(r) === name);
/** where: [[süzgeç, ad], …], üst çekmeceden gelen daraltma */
const pick = (rows, where = []) => where.reduce((list, [k, name]) => list.filter(isOf(k, name)), rows);
const sitesOf = (rows) => { const name = {}, wh = {}; rows.forEach((r) => { name[r[9]] = r[10] || r[9]; (wh[r[9]] ??= new Set()).add(r[11]); }); return groupRows(rows, (r) => r[9]).map((f) => ({ ...f, id: f.n, n: name[f.n] ?? f.n, wc: wh[f.n]?.size ?? 0 })); };
const sum = (rows) => groupRows(rows, () => 'x')[0];

/** Seçimi Filtreler'e yazar: bütün yaşlandırma sayfaları daralır, tek tuşla geri alınır */
function Narrow({ k, name }) {
  const { filter, setFilter } = useStock();
  if (BLANK.has(name) || filter[k] === name) return null;
  const run = () => { const was = filter; setFilter((f) => ({ ...f, [k]: name })); drillClose(); toast(`Yalnız ${name}`, { undo: () => setFilter(was) }); };
  return <Btn icon="filter" onClick={run}>Bütün sayfalarda süz</Btn>;
}
const say = (names, undo) => toast(names.length > 1 ? `${fN(names.length)} ürün eritme listesine eklendi` : 'Eritme listesine eklendi', { undo });
function MeltBtn({ names }) {
  const list = useMelt(), fresh = names.filter((n) => !list.includes(n));
  if (!names.length) return null;
  if (!fresh.length) return <Btn icon="check" onClick={() => drill({ type: 'melt' })}>Eritme listesinde</Btn>;
  return <Btn variant="primary" icon="plus" onClick={() => say(fresh, addMelt(fresh))}>{names.length > 1 ? 'Hepsini eritme listesine ekle' : 'Eritme listesine ekle'}</Btn>;
}

const Products = ({ list, val, sub }) => <ul className="sx-lines">{list.map((p) => <Line key={p.n} x={p} val={val(p)} sub={sub(p)} onClick={() => drill({ type: 'product', name: p.n })} />)}</ul>;
const Sites = ({ list, where }) => <ul className="sx-lines">{list.map((f) => <Line key={f.id} x={{ ...f, n: f.n || f.id }} sub={`${fN(f.wc)} depo, ${fN(f.pc)} ürün`} onClick={() => drill({ type: 'facility', id: f.id, where })} />)}</ul>;

function ProductPanel({ at, rows, nav }) {
  const list = useMemo(() => rows.filter((r) => (r[3] || 'Diğer') === at.name), [rows, at.name]), p = sum(list), sites = useMemo(() => sitesOf(list).sort(byQty), [list]);
  if (!p) return null;
  return (
    <Drawer title={at.name} sub="Ürün ayrıntısı" {...nav} foot={<><Narrow k="urun" name={at.name} /><MeltBtn names={list.some((r) => r[27] > 365) ? [at.name] : []} /></>}>
      <Facts items={[['Miktar', fmtTon(p.q)], ['Değer', usd(p.v)], ['Ort. yaş', `${fN(p.a)} gün`], ['Tesis', fN(p.sc)]]} />
      <AgingBar ag={p.ag} total={p.q} />
      <h3 className="sx-sub">Tesislere göre</h3>
      <ul className="sx-lines">{sites.map((s) => <Line key={s.id} x={s} sub={usd(s.v)} onClick={() => drill({ type: 'facility', id: s.id })} />)}</ul>
    </Drawer>
  );
}

function FacilityPanel({ at, rows, D, nav }) {
  const [tab, setTab] = useState('urun'), id = at.id ?? D.f.find((f) => f.n === at.name)?.id, list = useMemo(() => pick(rows, [...(at.where ?? []), ['site', id]]), [rows, at, id]), f = useMemo(() => sitesOf(list)[0], [list]);
  const items = useMemo(() => groupRows(list, GET[tab].get).sort(byQty), [list, tab]);
  if (!f) return null;
  return (
    <Drawer title={f.n} sub={at.where?.length ? `${at.where.at(-1)[1]} stoğu` : 'Tesis ayrıntısı'} {...nav} foot={<Narrow k="tesis" name={f.n} />}>
      <Facts items={[['Miktar', fmtTon(f.q)], ['Değer', usd(f.v)], ['Ort. yaş', `${fN(f.a)} gün`], ['Depo', fN(f.wc)]]} />
      <AgingBar ag={f.ag} total={f.q} />
      <div className="sx-tools"><Seg label="Kırılım" value={tab} onChange={setTab} options={[['urun', 'Ürünler'], ['l3', 'Seviye 3'], ['l2', 'Seviye 2']]} /></div>
      <ul className="sx-lines">{items.map((x) => <Line key={x.n} x={x} sub={usd(x.v)} onClick={() => drill(tab === 'urun' ? { type: 'product', name: x.n } : { type: 'group', k: tab, name: x.n, where: [...(at.where ?? []), ['site', id]], of: f.n })} />)}</ul>
    </Drawer>
  );
}

/** Şirket, grup, sorumlu, kategori ya da menşe; `bucket` verilirse yalnız o yaş */
function GroupPanel({ at, rows, nav }) {
  const where = [...(at.where ?? []), [at.k, at.name]], list = useMemo(() => pick(rows, where).filter((r) => !at.bucket || bucketOf(r[27]) === at.bucket), [rows, at]), g = sum(list), one = at.of || at.bucket, [tab, setTab] = useState(one ? 'p' : 'f');
  const sites = useMemo(() => sitesOf(list).sort(byVal), [list]), prods = useMemo(() => groupRows(list, (r) => r[3]).sort(byVal), [list]);
  if (!g) return null;
  return (
    <Drawer title={at.name} sub={at.bucket ? `${at.bucket} günlük stok` : at.of ? `${at.of} stoğu` : GET[at.k].l} {...nav} foot={<Narrow k={at.k} name={at.name} />}>
      <Facts items={[['Miktar', fmtTon(g.q)], ['Değer', usd(g.v)], ['Ort. yaş', `${fN(g.a)} gün`], ['Ürün', fN(g.pc)]]} />
      <AgingBar ag={g.ag} total={g.q} />
      {!one && <div className="sx-tools"><Seg label="Liste" value={tab} onChange={setTab} options={[['f', `Tesisler ${sites.length}`], ['p', `Ürünler ${prods.length}`]]} /></div>}
      {one && <h3 className="sx-sub">Ürünler</h3>}
      {tab === 'f' ? <Sites list={sites} where={where} /> : <Products list={prods} val={(p) => fmtTon(p.q)} sub={(p) => usd(p.v)} />}
    </Drawer>
  );
}

/** Yaşa göre: bir sütun (`bucket`) ya da bir eşikten eskisi (`old`) */
function AgePanel({ at, rows, nav }) {
  const old = at.type === 'old', list = useMemo(() => rows.filter((r) => (!old ? bucketOf(r[27]) === at.k : at.from === 365 ? r[27] > 365 : r[27] >= at.from)), [rows, at]);
  const prods = useMemo(() => groupRows(list, (r) => r[3]).sort(byVal), [list]), all = sum(rows), g = sum(list), year = old ? at.from === 365 : at.k === '365+', part = at.by === 'v' ? g?.v / all.v : g?.q / all.q;
  return (
    <Drawer title={old ? (year ? '365 günden eski stok' : '180 gün ve üzeri stok') : `${at.k} gün`} sub={at.by === 'v' ? 'Bu yaştaki stoğun değeri' : `${fN(prods.length)} ürün, değerlisi başta`} {...nav} foot={year && prods.length > 0 && <MeltBtn names={prods.map((p) => p.n)} />}>
      {!g ? <Empty title="Bu yaşta stok yok" /> : <>
        <Facts items={[...(at.by === 'v' ? [['Değer', usd(g.v)]] : [['Miktar', fmtTon(g.q)], ['Değer', usd(g.v)]]), ['Pay', pct(part * 100)], ['Ürün', fN(prods.length)]]} />
        <Products list={prods} val={(p) => usd(p.v)} sub={(p) => `${fmtTon(p.q)}, ${fN(p.sc)} tesis`} />
      </>}
    </Drawer>
  );
}

/** Risk bandı ya da tesis türü: tesis listesi */
function SitesPanel({ at, D, nav }) {
  const b = at.type === 'band' ? BANDS.find((x) => x.k === at.k) : null, list = D.f.filter((f) => (b ? f.a >= b.min && f.a < b.max : f.type === at.k)).sort(byQty);
  return <Drawer title={b ? `${b.l} tesisler` : FACILITY_TYPES[at.k].label} sub={`${b ? `${b.r}, ` : ''}${fN(list.length)} tesis, ${fmtTon(list.reduce((s, f) => s + f.q, 0))}`} {...nav}>{list.length ? <Sites list={list} /> : <Empty icon="factory" title="Bu grupta tesis yok" />}</Drawer>;
}

function LotsPanel({ rows, nav }) {
  const list = useMemo(() => nearLots(rows), [rows]), names = [...new Set(list.map((r) => r[3]))];
  return (
    <Drawer title="Bir yılı dolduracak partiler" sub={`${NEAR} gün içinde 365 günü geçer`} {...nav}>
      <Facts items={[['Parti', fN(list.length)], ['Miktar', fmtTon(list.reduce((s, r) => s + r[8], 0))], ['Değer', usd(list.reduce((s, r) => s + r[8] * r[25], 0))], ['Ürün', fN(names.length)]]} />
      <ul className="sx-lines">{list.map((r, i) => <Line key={i} x={{ n: r[3], q: r[8], a: r[27] }} sub={`${r[10] || r[9]}, ${fN(366 - r[27])} gün kaldı`} onClick={() => drill({ type: 'product', name: r[3] })} />)}</ul>
    </Drawer>
  );
}

function MeltPanel({ nav }) {
  const { calcRows } = useStock(), list = useMelt(), rows = useMemo(() => { const of = Object.fromEntries(oldProducts(calcRows).map((p) => [p.n, p])); return list.map((n) => of[n]).filter(Boolean).sort(byVal); }, [calcRows, list]);
  const q = rows.reduce((s, p) => s + p.q, 0), v = rows.reduce((s, p) => s + p.v, 0), num = (x, z) => ({ t: 'n', v: Math.round(x), z });
  const save = () => exportSheet({ file: `TYRO_EritmeListesi_${today()}.xlsx`, sheet: 'Eritme Listesi', cols: [34, 18, 18, 12, 10], aoa: [['Ürün', `Miktar (${MEASURE.word})`, 'Değer ($)', 'Ort. yaş (gün)', 'Tesis'], ...rows.map((p) => [p.n, num(p.q, '#,##0'), num(p.v, '"$"#,##0'), p.a, p.sc])] }).then(() => toast('Excel dosyası indirildi'), (e) => toast(e.message, { tone: 'bad' }));
  const drop = (n) => toast('Listeden çıkarıldı', { undo: dropMelt([n]) });
  return (
    <Drawer title="Eritme listesi" sub="Bir yılı aşan, satılacak stok" {...nav} foot={rows.length > 0 && <Btn icon="xls" onClick={save}>Excel</Btn>}>
      {rows.length ? <>
        <Facts items={[['Miktar', fmtTon(q)], ['Değer', usd(v)], ['Ürün', fN(rows.length)]]} />
        <ul className="sx-lines fam-melt">{rows.map((p) => <li key={p.n}><button type="button" className="sx-line" onClick={() => drill({ type: 'product', name: p.n })}><span className="sx-line-name"><b title={p.n}>{p.n}</b><small>{fmtTon(p.q)}, {fN(p.sc)} tesis</small></span><span className="sx-line-val"><b>{usd(p.v)}</b><Age d={p.a} /></span></button><IconBtn icon="close" label={`${p.n}: listeden çıkar`} size={15} onClick={() => drop(p.n)} /></li>)}</ul>
      </> : <Empty icon="package" title="Liste boş">365 günden eski ürünleri buraya ekle.<span className="sx-empty-acts"><Btn onClick={() => drill({ type: 'old', from: 365 })}>Eski ürünleri aç</Btn></span></Empty>}
    </Drawer>
  );
}

const PANEL = { product: ProductPanel, facility: FacilityPanel, group: GroupPanel, bucket: AgePanel, old: AgePanel, band: SitesPanel, kind: SitesPanel, lots: LotsPanel, melt: MeltPanel };
export function Drill() {
  const { gRows, D } = useStock(), stack = useDrill(), at = stack.at(-1), Panel = at && PANEL[at.type];
  return Panel ? <Panel key={stack.length} at={at} rows={gRows} D={D} nav={{ onClose: drillClose, onBack: stack.length > 1 ? drillBack : undefined }} /> : null;
}

/** Eğilim çekmecesinin altı: rakamdan listesine */
const INTO = { qty: ['Kırılımını aç', () => goTo('breakdown')], value: ['Kırılımını aç', () => goTo('breakdown')], avgAge: ['Risk Radarı', () => goTo('risk')], criticalStock: ['Kritik ürünleri aç', () => drill({ type: 'old', from: 180 })], facilities: ['Tesisleri aç', () => goTo('breakdown', 'fac')], products: ['Ürünleri aç', () => goTo('breakdown', 'prod')] };
export const TrendFoot = ({ k, onClose }) => (INTO[k] ? <Btn variant="primary" icon="right" onClick={() => { onClose(); INTO[k][1](); }}>{INTO[k][0]}</Btn> : null);
