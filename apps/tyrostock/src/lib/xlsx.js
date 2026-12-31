import { HDR } from './stock';

// Excel okuma ve yazma. SheetJS yalnız gerektiğinde yüklenir.
let loading = null;
export const loadXlsx = () => (loading ||= import('xlsx'));

/** aoa: satır dizisi; ilk satır başlık. cols: sütun genişlikleri (karakter) */
export async function exportSheet({ file, sheet, aoa, cols }) {
  const X = await loadXlsx();
  const ws = X.utils.aoa_to_sheet(aoa);
  if (cols) ws['!cols'] = cols.map((wch) => ({ wch }));
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, sheet);
  X.writeFile(wb, file);
}

const S = (k) => (r) => String(r[k] || '');
const N = (k, m = 1) => (r) => Math.round((Number(r[k]) || 0) * m) / m;
// ERP'nin "stok yaşlandırma" Excel çıktısındaki sütun adları → satır sırası (HDR)
const IMPORT = [S('Şirket hesapları kodu'), S('Şirket adı'), S('Madde kodu'), S('Ürün adı'), S('Menşe'), S('Proje no'), S('Ambalaj tipi'), S('Gümrük durumu'), N('Miktar'), S('Tesis'), S('Tesis adı'), S('Depo'), S('Ambar adı'), S('Parti numarası'),
  S('Seviye 1'), S('Seviye 1 Adı'), S('Seviye 2'), S('Seviye 2 Adı'), S('Seviye 3'), S('Seviye 3 Adı'), S('Seviye 4'), S('Seviye 4 Adı'), S('Seviye 5'), S('Seviye 5 Adı'),
  N('Birim fiyat (şirket para birimi)', 100), N('Birim fiyat (raporlama para birimi)', 10000), N('PurchWEAV', 100), N('PurchFIFO'), N('PurchLIFO'), N('ProdWEAV'), N('ProdFIFO'), N('ProdLIFO'), N('Sitting in site day')];

export async function readStockFile(file) {
  const [X, buf] = await Promise.all([loadXlsx(), file.arrayBuffer()]);
  const wb = X.read(new Uint8Array(buf), { type: 'array', cellDates: true });
  const json = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!json.length) throw new Error('Dosyada satır bulunamadı.');
  if (!('Miktar' in json[0]) || !('Madde kodu' in json[0])) throw new Error('Dosya stok yaşlandırma çıktısına benzemiyor: "Miktar" ve "Madde kodu" sütunları gerekli.');
  return json.map((r) => IMPORT.map((f) => f(r)));
}

export function downloadCsv(rows, file) {
  const q = (v) => { const s = String(v ?? ''); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const url = URL.createObjectURL(new Blob(['\uFEFF' + [HDR, ...rows].map((r) => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: file }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const today = () => new Date().toISOString().slice(0, 10);
