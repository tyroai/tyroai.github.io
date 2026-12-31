import { CLL, COUNTRY_LL, CTM, gC, gCountry } from './stock';

// STOK DURUMU HESAPLARI: ara servisin satırlarından okunur kayıtlar, filtre, kırılım ve özetler. Yalnız hesap; çizim yok.
// Miktarlar kg'dir; ağırlık birimi olmayan maddeler (Adet, M2) toplamlara katılmaz, ayrıca sayılır.
const MASS = { KG: 1, TON: 1000, MT: 1000, GR: 0.001 };
export const NONE = '(boş)';

// Yaşlandırma eşlemesinde bulunmayan tesis kodları (orada "Diğer" / "Yurtdışı" sayılır; burada yerine konur)
const CITY = { ANK: 'Ankara', URF: 'Şanlıurfa', KHM: 'Kahramanmaraş', GMLK: 'Bursa', KRS: 'Sakarya', KTH: 'Kütahya', BTM: 'Batman', MRD: 'Mardin', ADY: 'Adıyaman', TKD: 'Tekirdağ', 'TRY-TRB': 'Trabzon', 'TRY-AYD': 'Balıkesir', 'TRY-G2M': 'İstanbul', 'YLD-ESK': 'Eskişehir' };
export const CITY_LL = { ...CLL, Ankara: [39.93, 32.86], 'Şanlıurfa': [37.16, 38.79], 'Kahramanmaraş': [37.58, 36.93], Sakarya: [41.1, 30.69], 'Kütahya': [39.42, 29.98], Batman: [37.88, 41.13], Mardin: [37.31, 40.74], 'Adıyaman': [37.76, 38.28], 'Balıkesir': [39.31, 26.69], 'Eskişehir': [39.78, 30.52] };
const HOME = { SRUS: 'ABD', SRCA: 'Kanada', SAMA: 'Irak', MESQ: 'Irak', SUHO: 'Irak', GANA: 'Gana', TGAN: 'Gana', NOVA: 'Gana' };
const VIRTUAL = /^(P2SALE|IMPORT|INTER|VSL|RJCT|OPEN|SWAP|Cust Site|HST-BAYI|TYRO Yağ)$/i;   // yeri olmayan sistem tesisleri

export function placeOf(co, site, name) {
  if (!site || VIRTUAL.test(site)) return { country: 'Diğer', city: 'Diğer' };
  const own = CITY[site] || CITY[site.split('-')[0]];
  if (own) return { country: 'Türkiye', city: own };
  // Türk şehir öneki yurt dışı şirkette başka anlama gelebilir (SRCA'da MRS gibi): şirketin ülkesi önce gelir
  const known = gCountry(site, name), country = HOME[co] && (known === 'Diğer' || known === 'Türkiye') ? HOME[co] : known;
  return { country, city: country === 'Türkiye' ? (CTM[site] || gC(site, name)) : 'Yurtdışı' };
}

/** Ara servis yanıtı → satır nesneleri */
export function expand(rep) {
  const out = [], T = rep.traders || {};
  const places = {};
  for (const [item, batch, color, size, site, depot, pack, proj, q, q0, dim = ''] of rep.rows) {
    const [name = '', unit = '', l1 = '', l2 = '', l3 = '', l4 = '', l5 = '', dep = 0] = rep.items?.[item] || [];
    const u = String(unit).toUpperCase(), f = MASS[u] ?? (u ? 0 : 1), siteName = rep.sites?.[site] || site, pl = (places[site] ||= placeOf(rep.company, site, siteName));
    const trader = rep.projects?.[proj] || '', main = T[trader]?.[1] || trader, b = rep.batches?.[`${item}|${batch}`] || [], [freight = null, insurance = null] = rep.costs?.[proj] || [];
    out.push({
      // Aynı kod iki şirkette farklı ürün ya da yer olabilir: anahtar kod + addır
      pid: `${item}|${name}`, did: `${depot}|${rep.depots?.[depot] || ''}`, sid: `${site}|${siteName}`,
      co: rep.company, item, name: name || item, unit: unit || '', mass: f > 0, l1, l2, l3: l3 || NONE, l4: l4 || NONE, l5: l5 || NONE, dep: dep === 1, seed: item.startsWith('T'),
      batch, color, size, site, siteName: siteName || NONE, depot, depotName: rep.depots?.[depot] || depot || NONE, pack, proj, trader, traderName: T[trader]?.[0] || trader || NONE, mainName: T[main]?.[0] || main || NONE,
      entry: b[0] || '', ship: b[1] || '', decl: b[2] || '', dim, freight, insurance, vend: '', vendName: '', vendMore: 0, term: '', mode: '', buy: null, buyR: null, cost: null, costR: null, total: null, totalR: null, cur: '', curR: '', first: null, firstUnit: '', country: pl.country, city: pl.city, stock: q, q: f ? q * f : q, q0: f ? q0 * f : q0,
    });
  }
  return out;
}

/** Satıcı isteği rapordan sonra gelir: aynı sıradaki cevap satırlara yazılır. Satıcısı bulunmayan satır "(boş)" olur, boş yazı henüz okunmadı demektir */
export const withVendors = (rows, rep) => rows.map((r, i) => { const [vend = '', term = '', mode = '', vendMore = 0] = rep.rows[i] || []; return { ...r, vend, vendName: rep.suppliers?.[vend] || vend || NONE, vendMore, term: rep.terms?.[term] || term, mode: rep.modes?.[mode] || mode }; });

/** Fiyat isteğinin cevabı aynı sıradadır: [satınalma, satınalma (rpb), maliyet, maliyet (rpb)]; bulunamayan fiyat boş kalır. Toplam maliyet ERP'deki gibi miktar × birim maliyet */
export const withPrices = (rows, rep) => rows.map((r, i) => { const [buy, buyR, cost, costR] = (rep.rows[i] || [0, 0, 0, 0]).map((v) => v || null), [cur = '', curR = ''] = rep.currency || []; return { ...r, buy, buyR, cost, costR, total: cost && cost * r.stock, totalR: costR && costR * r.stock, cur, curR }; });
/** Grup içi zincirin ilk alış fiyatı: [fiyat, para birimi, ölçü]; siparişin kendi ölçüsüyledir. -1: zincir süresine sığmadı */
export const withFirst = (rows, rep) => rows.map((r, i) => { const got = rep.rows[i], [first = null, cur = '', unit = ''] = Array.isArray(got) ? got : []; return { ...r, first: first || null, firstUnit: first ? [cur, unit].filter(Boolean).join(' / ') : got === -1 ? 'süre yetmedi' : '' }; });

// ── Filtre: alan → değer. Ekrandaki her çubuk, harita yeri ve kutu aynı filtreyi kurar ──
export const FIELDS = { co: 'Şirket', l3: 'Seviye 3', l4: 'Seviye 4', l5: 'Seviye 5', name: 'Ürün', country: 'Ülke', city: 'Şehir', siteName: 'Tesis', depotName: 'Depo', traderName: 'Trader', mainName: 'Ana trader', vendName: 'Satıcı', proj: 'Proje', color: 'Menşe' };
export const VIEW_INIT = { f: {}, q: '', dep: true, seed: true };
/** Rapor gününde stoğu olan satır; öteki satırlar yalnız karşılaştırma gününde vardır */
export const held = (r) => r.q !== 0;

export function applyView(rows, view, find, skip) {
  const f = Object.entries(view.f).filter(([k, v]) => v && k !== skip);
  return rows.filter((r) => (view.dep || !r.dep) && (view.seed || !r.seed) && f.every(([k, v]) => r[k] === v) && (!find || find(r)));
}

/** Filtrenin ürün düzeyindeki bölümü: 12 aylık seyir yalnız madde bazında gelir */
export const ITEM_FIELDS = new Set(['co', 'l3', 'l4', 'l5', 'name']);

// ── Toplama ──
export function groupBy(rows, key, label = key) {
  const m = new Map();
  for (const r of rows) {
    const k = typeof key === 'function' ? key(r) : r[key];
    let o = m.get(k); if (!o) m.set(k, (o = { k, n: typeof label === 'function' ? label(r) : r[label], q: 0, q0: 0, c: 0, up: 0, dn: 0 }));
    if (r.mass) { const d = r.q - r.q0; o.q += r.q; o.q0 += r.q0; if (d > 0) o.up += d; else o.dn += d; }
    if (r.q) o.c++;
  }
  return [...m.values()].map((o) => ({ ...o, d: o.q - o.q0 }));
}
export const byQty = (a, b) => b.q - a.q;
export const byMove = (a, b) => Math.abs(b.d) - Math.abs(a.d);
/** Yüzde değişim; eksi ya da boş tabandan yüzde hesaplanmaz */
export const growth = (q, q0) => (q0 > 0 && q >= 0 ? ((q - q0) / q0) * 100 : null);

export function summary(rows) {
  const s = { q: 0, q0: 0, up: 0, dn: 0, lines: 0, other: {} };
  const set = { item: new Set(), site: new Set(), depot: new Set(), trader: new Set(), item0: new Set() };
  for (const r of rows) {
    const live = Math.abs(r.q) >= 0.0005;
    if (live) { s.lines++; set.item.add(r.pid); set.site.add(r.sid); set.depot.add(`${r.sid}|${r.did}`); if (r.trader) set.trader.add(r.trader); }
    if (Math.abs(r.q0) >= 0.0005) set.item0.add(r.pid);
    if (!r.mass) { if (live) s.other[r.unit] = (s.other[r.unit] || 0) + r.q; continue; }
    s.q += r.q; s.q0 += r.q0;
  }
  // Artan / azalan ürün düzeyindedir: depolar arası aktarım ne artış ne azalış sayılır
  for (const g of groupBy(rows, 'pid')) if (g.d > 0) s.up += g.d; else s.dn += g.d;
  return { ...s, items: set.item.size, items0: set.item0.size, sites: set.site.size, depots: set.depot.size, traders: set.trader.size };
}

// Stok yoğunluğu: kaydın toplam stoktaki payı. Maviden (az) griye, turuncuya (yoğun); renk seçimi kullanıcının
export const DENSITY = [
  { min: 0.2, l: '%20 ve üzeri', c: '#c2571a', ink: '#fff' }, { min: 0.1, l: '%10 – %20', c: '#f0b48a', ink: '#3b1d08' }, { min: 0.05, l: '%5 – %10', c: '#d3d8de', ink: '#17191d' },
  { min: 0.01, l: '%1 – %5', c: '#8fb8ec', ink: '#10233f' }, { min: -Infinity, l: "%1'in altı", c: '#1f5fc4', ink: '#fff' },
];
export const densityOf = (q, total) => DENSITY.find((d) => (total > 0 ? q / total : 0) >= d.min);

/** Seyir: ayın stoğu dönem ortalamasının neresinde; renkler yoğunluk ölçeğiyle aynı, mavi düşük, turuncu yüksek */
export const LEVEL = [[1.2, '%20+ üstü'], [1.05, '%5 – %20 üstü'], [0.95, 'ortalama ±%5'], [0.8, '%5 – %20 altı'], [-Infinity, 'ortalamanın %20+ altı']].map(([min, l], i) => ({ min, l, c: DENSITY[i].c }));
export const levelOf = (q, avg) => (avg > 0 ? LEVEL.find((d) => q / avg >= d.min) : LEVEL[2]);

/** Harita yerleri: ülke ya da şehir */
export function placesOf(rows, mode) {
  const src = mode === 'world' ? rows : rows.filter((r) => r.country === 'Türkiye'), key = mode === 'world' ? 'country' : 'city', ll = mode === 'world' ? COUNTRY_LL : CITY_LL, sites = new Map();
  src.forEach((r) => { if (r.q) { if (!sites.has(r[key])) sites.set(r[key], new Set()); sites.get(r[key]).add(r.siteName); } });
  return groupBy(src, key).filter((p) => p.q > 0 || p.q0 > 0).map((p) => ({ ...p, fc: sites.get(p.k)?.size || 0, lat: (ll[p.n] || [39, 35])[0], lng: (ll[p.n] || [39, 35])[1] })).sort(byQty);
}

/** Kırılım ağacı: levels = [[anahtar, etiket, kod?], …]; düğümler miktara göre sıralı */
export function tree(rows, levels, sort = (a, b) => b.q - a.q, path = '') {
  if (!levels.length) return [];
  const [[key, label, code], ...rest] = levels, m = new Map();
  rows.forEach((r) => { const k = `${r[key]}`; if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
  return [...m.entries()].map(([k, list]) => {
    const [g] = groupBy(list, () => 1), units = new Set(list.map((r) => r.unit.toUpperCase())), mass = list.some((r) => r.mass);
    // Tek ve ağırlık olmayan birimde (Adet) düğüm kendi birimiyle yazılır
    const own = !mass && units.size === 1 ? { q: list.reduce((s, r) => s + r.q, 0), q0: list.reduce((s, r) => s + r.q0, 0), unit: list[0].unit } : null;
    return { id: `${path}/${k}`, n: list[0][label] || NONE, code: code ? list[0][code] : '', q: own ? own.q : g.q, q0: own ? own.q0 : g.q0, d: own ? own.q - own.q0 : g.d, unit: own?.unit || '', c: list.filter((r) => r.q).length, rows: list, rest };
  }).sort(sort);
}

/** Kare yakını dilimleme: değerler büyükten küçüğe; dönen kutular {x,y,w,h} verilen alanı tam kaplar */
export function squarify(values, x, y, w, h) {
  const total = values.reduce((s, v) => s + v, 0), out = []; if (!(total > 0) || w <= 0 || h <= 0) return values.map(() => ({ x, y, w: 0, h: 0 }));
  const k = (w * h) / total; let i = 0;
  while (i < values.length) {
    const side = Math.min(w, h); let sum = 0, worst = Infinity, j = i;
    while (j < values.length) { const v = values[j] * k, s = sum + v, lo = values[j] * k, hi = values[i] * k, r = Math.max((side * side * hi) / (s * s), (s * s) / (side * side * lo)); if (r > worst) break; worst = r; sum = s; j++; }
    const t = sum / side; let at = 0;
    for (let n = i; n < j; n++) { const len = (values[n] * k) / t; out.push(w >= h ? { x, y: y + at, w: t, h: len } : { x: x + at, y, w: len, h: t }); at += len; }
    if (w >= h) { x += t; w -= t; } else { y += t; h -= t; }
    i = j;
  }
  return out;
}

/** 12 aylık seyir: şirketlerin madde bazındaki ay sonları, ürün düzeyindeki filtreyle toplanır */
export function trendOf(reps, view, find) {
  if (!reps.length) return [];
  const f = Object.fromEntries(Object.entries(view.f).filter(([k]) => ITEM_FIELDS.has(k)));
  const sum = reps[0].points.map((p) => ({ date: p, q: 0 }));
  for (const rep of reps) {
    const rows = expand({ company: rep.company, items: rep.info, rows: Object.keys(rep.items).map((id) => [id, '', '', '', '', '', '', '', 1, 0]) });
    for (const r of applyView(rows, { ...view, f }, find)) if (r.mass) { const k = MASS[r.unit.toUpperCase()] || 1; rep.items[r.item].forEach((v, i) => { sum[i].q += v * k; }); }
  }
  return sum;
}

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dmy = (s) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` : '');
/** Hazır karşılaştırma günleri: rapor gününden önceki ay, çeyrek ve yıl sonu, bir yıl önce */
export function presets(date) {
  const [y, m, d] = date.split('-').map(Number);
  const list = [['Geçen ay sonu', iso(new Date(y, m - 1, 0))], ['Geçen çeyrek sonu', iso(new Date(y, Math.floor((m - 1) / 3) * 3, 0))], ['Geçen yıl sonu', iso(new Date(y - 1, 11, 31))], ['Geçen yıl bugün', iso(new Date(y - 1, m - 1, Math.min(d, new Date(y - 1, m, 0).getDate())))]];
  return list.filter(([, v], i) => list.findIndex((x) => x[1] === v) === i);
}
