import { tyroBrandSvg } from '../tyro-brand/brandSvg.js';
import { BK, bandOf } from './aging';
import { fN, pct } from './format';
import { buildGroupPivot, buildPivot, gGrp } from './stock';
import { exportSheet, loadXlsx, today } from './xlsx';

// KIRILIM RAPORU: sekmeler, gruplama, Excel ve PDF çıktısı
export const TABS = [
  { id: 'grp', l: 'Grup' }, { id: 'mtra', l: 'Ana Trader', code: 35, name: 37 }, { id: 'tra', l: 'Trader', code: 34, name: 36 }, { id: 'comp', l: 'Şirket', idx: 0, lbl: 1 }, { id: 'fac', l: 'Tesis', idx: 9, lbl: 10 },
  { id: 'l2', l: 'Seviye 2', idx: 16, lbl: 17 }, { id: 'l3', l: 'Seviye 3', idx: 18, lbl: 19 }, { id: 'origin', l: 'Menşe', idx: 4, lbl: 4 }, { id: 'prod', l: 'Ürünler', idx: 3, lbl: 3 },
];
export function pivotOf(rows, tab) {
  if (tab.id === 'grp') return buildGroupPivot(rows, (r) => gGrp(r[0]));
  if (!tab.name) return buildPivot(rows, tab.idx, tab.lbl);
  const show = (r) => String(r[tab.name] || '').trim() || String(r[tab.code] || '').trim() || '(Atanmamış)', codes = {};
  rows.forEach((r) => { codes[show(r)] ??= String(r[tab.code] || '').trim(); });
  return buildGroupPivot(rows, show).map((x) => ({ ...x, code: codes[x.n] }));
}
export const sortPivot = (pv, { k, dir }) => { const val = (r) => (k === 'total' ? r.total : k === 'totalVal' ? r.totalVal : k === 'avg' ? r.avg : r.ag[k] || 0); return [...pv].sort((a, b) => (k === 'n' ? a.n.localeCompare(b.n, 'tr') : val(a) - val(b)) * dir); };
export const totalsOf = (pv) => { const ag = Object.fromEntries(BK.map((b) => [b.k, pv.reduce((s, r) => s + (r.ag[b.k] || 0), 0)])), total = pv.reduce((s, r) => s + r.total, 0), totalVal = pv.reduce((s, r) => s + r.totalVal, 0), d = pv.reduce((s, r) => s + r.td, 0); return { ag, total, totalVal, avg: total > 0 ? Math.round(d / total) : 0 }; };

/** Kolonlar ekrandaki sırayla iner; `bar` yalnız ekranda vardır */
export async function breakdownXlsx(tab, pv, t, order) {
  await loadXlsx();
  const num = (v, z) => ({ t: 'n', v, z }), share = (r) => (r === t ? 100 : t.total > 0 ? +((r.total / t.total) * 100).toFixed(2) : 0);
  const COL = {
    total: ['Toplam Miktar (kg)', 18, (r) => num(Math.round(r.total), '#,##0')], totalVal: ['Toplam Değer ($)', 18, (r) => num(Math.round(r.totalVal), '"$"#,##0')], avg: ['Ort. Yaş (gün)', 12, (r) => num(r.avg, '0" gün"')],
    ...Object.fromEntries(BK.map((b) => [b.k, [`${b.k} gün`, 14, (r) => num(Math.round(r.ag[b.k] || 0), '#,##0')]])), share: ['% Pay', 10, (r) => num(share(r), '0.00"%"')],
  };
  const cols = order.filter((k) => COL[k]).map((k) => COL[k]), line = (n, r) => [n, ...cols.map((c) => c[2](r))];
  return exportSheet({ file: `TYRO_${tab.l.replace(/\s+/g, '')}_Rapor_${today()}.xlsx`, sheet: `${tab.l} Raporu`, cols: [32, ...cols.map((c) => c[1])], aoa: [[tab.l, ...cols.map((c) => c[0])], ...pv.map((r) => line(r.n, r)), line('TOPLAM', t)] });
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const logoSvg = tyroBrandSvg({ height: 26, product: 'stock', color: '#0d8a6a' });
/** Yazdırma penceresi; tarayıcı pencereyi engellerse false döner */
export function breakdownPdf(tab, pv, t, scope) {
  const w = window.open('', '_blank');
  if (!w) return false;
  const now = new Date(), age = (d) => `<span class="age"><i style="background:${bandOf(d).c}"></i>${fN(d)} gün</span>`;
  const cells = (r) => `<td class="n"><b>${fN(r.total)}</b></td><td class="n">$${fN(r.totalVal)}</td><td class="n">${age(r.avg)}</td>${BK.map((b) => { const v = r.ag[b.k] || 0; return `<td class="n${v ? '' : ' z'}">${v ? fN(v) : '–'}${v && r.total ? `<small>${pct((v / r.total) * 100, 0)}</small>` : ''}</td>`; }).join('')}<td class="n">${pct(t.total > 0 ? (r.total / t.total) * 100 : 0)}</td>`;
  w.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>tyro Stock — ${esc(tab.l)} kırılımı</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;padding:20px;font:12px/1.4 "Inter Variable",Inter,"Segoe UI",Arial,sans-serif;color:#17191d}header{display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid #dfe2e8}header>div:first-child{display:flex;align-items:center;gap:10px}header p{margin:0;text-align:right;color:#636366}header b{display:block;font-size:15px;color:#0a0a0a}dl{display:flex;margin:16px 0}dl div{flex:1;padding-left:14px;border-left:1px solid #dfe2e8}dt{color:#636366}dd{margin:0;font-size:17px;font-weight:600}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th{padding:8px 6px;font-size:10.5px;font-weight:500;text-align:left;color:#3f434b;border-block:1px solid #dfe2e8}th i,.age i{display:inline-block;width:7px;height:7px;margin-right:5px;border-radius:2px}.age i{border-radius:50%}td{padding:6px;font-size:10.5px;border-bottom:1px solid #eceef2}.n{text-align:right;white-space:nowrap}.z{color:#b5b9c1}small{margin-left:3px;font-size:9px;color:#7a808b}thead{display:table-header-group}tr{break-inside:avoid}tfoot{display:table-row-group}tfoot td{font-weight:600;border-top:1px solid #b9bec8}footer{display:flex;justify-content:space-between;margin-top:16px;font-size:10px;color:#7a808b}</style></head><body><header><div>${logoSvg}</div><p><b>${esc(tab.l)} kırılımı, stok yaşlandırma</b>${now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}${scope ? ` · ${esc(scope)}` : ''}</p></header><dl><div><dt>Kayıt</dt><dd>${fN(pv.length)}</dd></div><div><dt>Toplam miktar</dt><dd>${fN(t.total)} kg</dd></div><div><dt>Toplam değer</dt><dd>$${fN(t.totalVal)}</dd></div><div><dt>Ortalama yaş</dt><dd>${fN(t.avg)} gün</dd></div></dl><table><thead><tr><th>${esc(tab.l)}</th><th class="n">Miktar (kg)</th><th class="n">Değer</th><th class="n">Ort. yaş</th>${BK.map((b) => `<th class="n"><i style="background:${b.c}"></i>${b.k}</th>`).join('')}<th class="n">Pay</th></tr></thead><tbody>${pv.map((r) => `<tr><td>${esc(r.n)}</td>${cells(r)}</tr>`).join('')}</tbody><tfoot><tr><td>Toplam</td>${cells(t)}</tr></tfoot></table><footer><span>TYRO Tech · tyro Stock</span><span>${now.toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })} · © ${now.getFullYear()} TYRO Tech</span></footer></body></html>`);
  w.document.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch { /* pencere kapatıldı */ } }, 400);
  return true;
}
