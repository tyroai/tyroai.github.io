import { BANDS, BK, FACILITY_TYPES, bucketOf } from './aging';
import { fmt, fmtTon, fN, pct } from './format';
import { gGrp } from './stock';

// EKRAN HESAPLARI: Risk Radarı ve İçgörüler. Miktar kg, değer = miktar × birim fiyat $, yaş = miktar ağırlıklı PurchFIFO.
export const emptyAg = () => Object.fromEntries(BK.map((b) => [b.k, 0]));
export function groupRows(rows, get) {
  const m = new Map();
  rows.forEach((r) => {
    const n = get(r) || 'Diğer'; let o = m.get(n);
    if (!o) m.set(n, (o = { n, q: 0, v: 0, d: 0, sites: new Set(), prods: new Set(), ag: emptyAg() }));
    o.q += r[8]; o.v += r[8] * r[25]; o.d += r[8] * r[27]; o.sites.add(r[9]); o.prods.add(r[3]); o.ag[bucketOf(r[27])] += r[8];
  });
  return [...m.values()].map((x) => ({ ...x, a: x.q > 0 ? Math.round(x.d / x.q) : 0, sc: x.sites.size, pc: x.prods.size }));
}

export function riskOf(rows, D) {
  const byQty = (a, b) => b.q - a.q;
  const value = emptyAg(); rows.forEach((r) => { value[bucketOf(r[27])] += r[8] * r[25]; });
  const prods = groupRows(rows, (r) => r[3]), big = prods.filter((p) => p.q >= 1000);
  const bands = BANDS.map((b) => { const facs = D.f.filter((f) => f.a >= b.min && f.a < b.max).sort(byQty); return { ...b, facs, count: facs.length, qty: facs.reduce((s, f) => s + f.q, 0) }; });
  return {
    bands, value, valueTotal: Object.values(value).reduce((s, v) => s + v, 0),
    oldest: [...big].sort((a, b) => b.a - a.a).slice(0, 10), youngest: [...big].sort((a, b) => a.a - b.a).slice(0, 10),
    top: [...prods].sort(byQty).slice(0, 10), bottom: prods.filter((p) => p.q > 0).sort((a, b) => a.q - b.q).slice(0, 10),
  };
}

export function insightsOf(rows, D) {
  const byVal = (a, b) => b.v - a.v, tq = D.s.totalQty;
  const comps = groupRows(rows, (r) => r[1] || r[0]).sort(byVal);
  const l2s = groupRows(rows, (r) => r[17]).sort(byVal).slice(0, 8);
  const facs = [...D.f].sort(byVal).slice(0, 12);
  const old = rows.filter((r) => r[27] > 365), critQty = old.reduce((s, r) => s + r[8], 0), critVal = old.reduce((s, r) => s + r[8] * r[25], 0);
  const qty180 = rows.reduce((s, r) => s + (r[27] >= 180 ? r[8] : 0), 0);
  const critAll = groupRows(old, (r) => r[3]).sort(byVal), critProds = critAll.slice(0, 8);
  const critPct = tq > 0 ? (critQty / tq) * 100 : 0, pct180 = tq > 0 ? (qty180 / tq) * 100 : 0;
  const types = Object.entries(FACILITY_TYPES).map(([k, t]) => { const f = D.f.filter((x) => x.type === k), q = f.reduce((s, x) => s + x.q, 0); return { k, l: t.label, c: t.color, count: f.length, q, v: f.reduce((s, x) => s + x.v, 0), a: q > 0 ? Math.round(f.reduce((s, x) => s + x.a * x.q, 0) / q) : 0 }; }).filter((t) => t.count > 0);
  const grps = groupRows(rows, (r) => gGrp(r[0])).map((g) => { const list = rows.filter((r) => gGrp(r[0]) === g.n), crit = list.reduce((s, r) => s + (r[27] > 365 ? r[8] : 0), 0); return { ...g, cc: new Set(list.map((r) => r[1] || r[0] || '')).size, crit, critPct: g.q > 0 ? (crit / g.q) * 100 : 0 }; }).sort(byVal);
  const named = grps.filter((g) => g.n !== 'Diğer'), critGrps = named.filter((g) => g.critPct > 5);
  const byAge = [...D.f].sort((a, b) => b.a - a.a), worst = byAge[0], best = byAge[byAge.length - 1];
  const oldGrp = [...named].sort((a, b) => b.a - a.a)[0], oldComp = [...comps].sort((a, b) => b.a - a.a)[0];

  // tone: critical · warn · info · ok
  const findings = [];
  const say = (tone, icon, t, d) => findings.push({ tone, icon, t, d });
  if (critPct > 5) say('critical', 'alert', 'Kritik yaşlanma', `Toplam stoğun ${pct(critPct)} kadarı 365 günden eski. Değeri $${fmt(critVal)}; acil değerlendirme gerekir.`);
  else if (critPct > 0) say('warn', 'clock', 'Yaşlı stok izleniyor', `365 günden eski stok ${pct(critPct)}, yani ${fN(critQty)} kg. Oran şimdilik düşük.`);
  if (oldGrp && grps.length > 1) say('info', 'layers', 'Şirket grupları', `En yaşlı grup ${oldGrp.n}: ortalama ${oldGrp.a} gün, ${oldGrp.cc} şirket. En büyük portföy ${named[0].n}: $${fmt(named[0].v)}.`);
  if (critGrps.length) say('critical', 'alert', `${critGrps[0].n} grubu risk altında`, `Grubun ${pct(critGrps[0].critPct)} kadarı 365 günden eski (${fmtTon(critGrps[0].crit)}); ${critGrps[0].cc} şirketi etkiliyor.`);
  if (pct180 > 20) say('warn', 'clock', '180 günü aşan stok yoğun', `Stoğun ${pct(pct180)} kadarı 180 günü geçti: ${fmtTon(qty180)}.`);
  if (worst) say('info', 'factory', 'Tesisler arası fark', `En yaşlı tesis ${worst.n} (${worst.a} gün), en genç ${best.n} (${best.a} gün). Fark ${worst.a - best.a} gün.`);
  if (oldComp && comps.length > 1) say('info', 'building', 'Şirketler', `En yaşlı stok ${oldComp.n} şirketinde: ortalama ${oldComp.a} gün. En büyük portföy ${comps[0].n}: $${fmt(comps[0].v)}.`);

  const actions = [];
  const todo = (pri, t, d) => actions.push({ pri, t, d });
  if (critProds.length) todo('Yüksek', `365 günden eski ${critAll.length} ürün için eritme planı oluşturun`, `En büyüğü ${critProds[0].n}: ${fmtTon(critProds[0].q)}, $${fmt(critProds[0].v)}`);
  if (critGrps.length) todo('Yüksek', `${critGrps.map((g) => g.n).join(', ')} grubundaki eski stoğu azaltın`, `${critGrps.length} grupta 365 günden eski stok oranı %5'in üzerinde`);
  if (worst && worst.a > 180) todo('Yüksek', `${worst.n} tesisinde devir hızını artırın`, `Tesisin ortalama stok yaşı ${worst.a} gün`);
  if (pct180 > 15) todo('Orta', `180 günü aşan stok oranını ${pct(pct180, 0)} düzeyinden düşürün`, 'Satış ve lojistikle ortak plan gerekir');
  if (named.length > 1) { const ages = named.map((g) => g.a), spread = Math.max(...ages) - Math.min(...ages); if (spread > 30) todo('Orta', `Gruplar arasındaki ${spread} günlük yaş farkını dengeleyin`, 'Yaşlı gruptan aktarım ya da öncelikli satış'); }
  if (D.s.facilityCount > 5) todo('Normal', `${D.s.facilityCount} tesis arasında stok dengelemesini değerlendirin`, 'Yaşlı stoğu olan tesisten genç stoğu olan tesise aktarım');
  return { comps, l2s, facs, critQty, critVal, critPct, critProds, critCount: critAll.length, qty180, pct180, types, findings, actions };
}
