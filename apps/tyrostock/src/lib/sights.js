// TYRO'nun gördükleri ve "Nasıl okunur?" adımları. Rakamlar ekrandakiyle aynı hesaptan gelir (`analysis.js`, `status.js`), cümle en çok 14 sözcük.
import { fmt, fmtTon, fN, pct } from './format';
import { groupRows } from './analysis';
import { drill, goTo } from './drill';
import { addMelt, oldProducts } from './melt';
import { byQty, groupBy, held, summary } from './status';
import { gGrp } from './stock';

const usd = (v) => `$${fmt(v)}`, q365 = (rows) => rows.reduce((s, r) => s + (r[27] > 365 ? r[8] : 0), 0);
/** Bu kadar gün içinde bir yılı dolduracak partiler */
export const NEAR = 30;
export const nearLots = (rows) => rows.filter((r) => r[27] <= 365 && r[27] + NEAR > 365).sort((a, b) => b[27] - a[27]);

/** Işığın yeri: sayfadaki ilk eşleşen kutu, görünen kısmı kadar. Yer önce görünür alana kaydırılır. */
const find = (sel) => document.querySelector(`.ts-main ${sel}`) ?? document.querySelector(sel);
function reveal(sel, tries = 30) {
  const el = find(sel), room = document.querySelector('.ts-scroll');
  if (el && room?.contains(el)) el.scrollIntoView({ block: el.offsetHeight < room.clientHeight * 0.6 ? 'center' : 'start' });
  else if (!el && tries) setTimeout(reveal, 50, sel, tries - 1);
}
const spot = (sel) => ({
  before: () => reveal(sel),
  at: () => {
    const el = find(sel); if (!el) return null;
    const r = el.getBoundingClientRect(), room = document.querySelector('.ts-scroll'), b = room?.contains(el) ? room.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const left = Math.max(r.left, b.left), top = Math.max(r.top, b.top), width = Math.min(r.right, b.right) - left, height = Math.min(r.bottom, b.bottom) - top;
    return width > 0 && height > 0 ? { left, top, width, height } : null;
  },
});

const meltOne = (name) => ({ label: 'Eritme listesine ekle', done: 'Eritme listesine eklendi', run: () => addMelt([name]) });
const open = (label, x) => ({ label, done: false, end: true, run: () => { setTimeout(drill, 0, x); } });

/** Yaşlandırma tarafı: sayfa sayfa, önemlisi başta. `list` eritme listesi */
export function agingSights(rows, D, list) {
  if (!rows.length) return [];
  const out = [], say = (page, id, sel, text, action) => out.push({ page, id, text, action, ...spot(sel) });
  const top = oldProducts(rows)[0], near = nearLots(rows), worst = [...D.f].sort((a, b) => b.a - a.a)[0];
  const grp = groupRows(rows, (r) => gGrp(r[0])).filter((g) => g.n !== 'Diğer').map((g) => ({ ...g, old: (q365(rows.filter((r) => gGrp(r[0]) === g.n)) / (g.q || 1)) * 100 })).sort((a, b) => b.old - a.old)[0];
  if (top && !list.includes(top.n)) say('home', `erit-${top.n}`, '.sx-cols > :last-child', `${top.n}: ${fmtTon(top.q)} bir yılı aştı, değeri ${usd(top.v)}.`, meltOne(top.n));
  if (near.length) say('risk', `yakin-${near.length}-${near[0][13]}`, '.sx-cols > :nth-child(6)', `${fN(near.length)} parti ${NEAR} gün içinde bir yılı dolduracak: ${fmtTon(near.reduce((s, r) => s + r[8], 0))}.`, open('Partileri aç', { type: 'lots' }));
  if (worst?.a > 180) say('risk', `tesis-${worst.id}`, '.cd-bands', `En yaşlı tesis ${worst.n || worst.id}: ortalama ${fN(worst.a)} gün, ${fmtTon(worst.q)}.`, open('Tesisi aç', { type: 'facility', id: worst.id }));
  if (grp?.old > 5) say('insights', `grup-${grp.n}`, '.in-finds', `${grp.n} grubunda bir yılı aşan stoğun payı ${pct(grp.old)}.`, open('Grubu aç', { type: 'group', k: 'grp', name: grp.n }));
  return out;
}

/** Stok Durumu tarafı: yalnız rapor okununca. `setView` süzgeci değiştirir, geri alınır */
export function statusSights({ run, rows, trend, view, setView }) {
  if (!run || run.busy || !rows.length) return [];
  const live = rows.filter(held), total = summary(live).q, out = [], say = (id, sel, text, action) => out.push({ page: 'stok-panosu', id, text, action, ...spot(sel) });
  const only = (k, v) => ({ label: 'Yalnız bunu göster', done: 'Süzüldü', run: () => { const was = view.f[k]; setView((s) => ({ ...s, f: { ...s.f, [k]: v } })); return () => setView((s) => ({ ...s, f: { ...s.f, [k]: was } })); } });
  const item = groupBy(live, 'name').sort(byQty)[0], depot = groupBy(live, 'depotName').sort(byQty)[0], avg = trend?.length ? trend.reduce((s, p) => s + p.q, 0) / trend.length : 0;
  const share = (x) => pct((x.q / total) * 100);
  if (total > 0 && item?.q > 0 && !view.f.name) say(`urun-${item.n}`, '.st-tree', `En büyük stok ${item.n}: ${fmtTon(item.q)}, payı ${share(item)}.`, only('name', item.k));
  if (total > 0 && depot?.q > 0 && !view.f.depotName) say(`depo-${depot.n}`, '.mp-card', `En dolu depo ${depot.n}: ${fmtTon(depot.q)}, payı ${share(depot)}.`, only('depotName', depot.k));
  if (avg > 0) { const last = trend[trend.length - 1].q, gap = ((last - avg) / avg) * 100; if (Math.abs(gap) >= 5) say(`seyir-${Math.round(gap)}`, '.st-trend', `Stok on iki ay ortalamasının ${pct(Math.abs(gap))} ${gap > 0 ? 'üstünde' : 'altında'}.`, { label: 'Değişimi aç', done: false, end: true, run: () => { setTimeout(goTo, 0, 'stok-karsilastirma'); } }); }
  return out;
}

const QUERY = ['.st-query', "Günü ve şirketi seç, Hesapla'ya bas."], GRID = ['.cd-tablecard .sx-tablewrap', 'Başlığa bas sırala, sürükle yerini değiştir.'];
const TOURS = {
  home: [['.cd-sum-main', 'Toplam stok; şerit yaşını gösterir: yeşil taze, bordo bir yıldan eski.'], ['.cd-sum dl', 'Rakama bas, aylık seyri açılsın.'], ['.mp-card', 'Bir yere bas, tesisleri ve depoları yanda açılsın.'], ['.sx-cols', 'Sütuna bas, o yaştaki ürünler listelensin.']],
  risk: [['.cd-bands', 'Tesisler ortalama yaşına göre dört gruba ayrılır. Gruba bas, tesisleri açılsın.'], ['.sx-cols', 'Paranın ne kadarı kaç gündür bekliyor; sütuna bas.'], ['.cd-grid', 'En yaşlı ve en büyük ürünler; satıra bas.']],
  insights: [['.in-finds', 'Satıra bas, arkasındaki stok açılsın.'], ['.in-acts', 'Önemliden başlar; düğme ilgili listeyi açar.'], ['.in-heat', 'Koyu kare: o yaşta daha çok stok. Kareye bas.']],
  erp: [['.ts-searchbox', 'Ürün, tesis ya da sorumlu ara; bütün sayfalar süzülür.'], GRID, ['.cd-tabletools', 'Satır ekle, süz, Excel olarak indir.']],
  raw: [['.cd-tabletools', "ERP'den gelen kayıtlar; ara ve indir."], GRID],
  breakdown: [['.bd-tabs', 'Stoğu hangi başlıkla böleceğini seç.'], ['.bd-table', 'Satıra bas, tesisleri ve ürünleri açılsın.'], ['.cd-tabletools', 'Excel ve PDF buradan iner.']],
  stock: [['.cd-tablecard .sx-tablewrap', 'Satıra bas, tesisin ürünleri açılsın.'], ['.cd-tabletools', 'Ara ya da Excel olarak indir.']],
  'stok-panosu': [QUERY, ['.mp-card', 'Bir yere bas, bütün sayfa oraya insin.'], ['.st-tree', 'Büyük kare çok stok; bas, sayfa o ürüne insin.'], ['.st-trend', 'Son on iki ayın stoğu; turuncu, ortalamanın üstü.']],
  'stok-durumu': [QUERY, ['.cd-tabletools .cd-seg', 'Aynı stoğu ürüne, depoya ya da kişiye göre aç.'], ['.cd-tablecard .sx-tablewrap', 'Oka bas, depoya ve partiye in.']],
  'stok-karsilastirma': [QUERY, ['.cd-sum', 'İki gün arasında artan, azalan ve net fark.'], ['.cd-tablecard', 'En çok değişen başta; yeşil arttı, kırmızı azaldı.']],
};
const MENU = [['.ts-nav', 'Üstte stok yaşı, altta seçtiğin günün stoğu.'], ['.fam-set', 'Başka sektörün verisiyle dene.']];
/** Açık sayfayı öğreten adımlar; sayfada olmayan yer atlanır */
export const tourOf = (page) => (TOURS[page] ?? MENU).filter(([sel]) => find(sel)).map(([sel, text]) => ({ text, ...spot(sel) }));
