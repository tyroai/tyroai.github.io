/**
 * Kolon sırası tercihi — tablo başına, bu tarayıcıda.
 *
 * Sabit Giderler'in `fixed-costs/columns.ts` dosyasındaki iki kuralın
 * genelleştirilmiş hâli. Veri Yönetimi'nde ~15 farklı tablo var (projeler,
 * alt projeler, satırlar, gemi, gider, bütçe…) ve her birinin kendi alan
 * kümesi olduğu için sıra TABLO BAŞINA saklanır; hepsini tek anahtara
 * yazmak, bir tablodaki sürüklemeyi diğerine bulaştırırdı.
 *
 * İki kural `visibility.js`'ten miras (aynı gerekçelerle):
 *
 *   • Kayıtta olmayan YENİ alan SONA eklenir. Dataverse'e bir kolon
 *     eklendiğinde kullanıcının kurduğu düzen bozulmamalı.
 *   • Artık var olmayan alan sessizce düşer. Şemadan kalkmış bir alan için
 *     boş kolon basmak, hata göstermekten de kötüdür.
 *
 * Kapsam bu tarayıcıdır — paylaşılabilir bir yer yok ve bir kolon sırası
 * Dataverse'e yazılacak türden bir tercih değil.
 */

const PREFIX = "tyrotrade-dm-columns-v1:";

function keyFor(tableId: string): string {
  return PREFIX + tableId;
}

export function readColumnOrder(tableId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(keyFor(tableId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeColumnOrder(tableId: string, fields: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyFor(tableId), JSON.stringify(fields));
  } catch {
    // Kota dolu ya da depolama kapalı — sıra bu oturumda yaşar, kalıcı olmaz.
  }
}

export function clearColumnOrder(tableId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(keyFor(tableId));
  } catch {
    /* yok sayılır */
  }
}

/**
 * Kayıtlı sırayı MEVCUT alanlara uygular.
 *
 * @param available Tablonun bu anda basacağı alanlar (keşfedilmiş ya da açık).
 * @param saved     Kullanıcının kaydettiği sıra (boş olabilir).
 */
export function applyColumnOrder(available: string[], saved: string[]): string[] {
  if (saved.length === 0) return available;
  const set = new Set(available);
  // Önce kayıttaki sıra — ama yalnızca hâlâ var olanlar.
  const ordered = saved.filter((f) => set.has(f));
  // Sonra kayıtta adı geçmeyen yeniler, keşif sıralarını koruyarak.
  const seen = new Set(ordered);
  for (const f of available) if (!seen.has(f)) ordered.push(f);
  return ordered;
}

/** Kayıtlı sıra, verilen alan kümesi için varsayılandan farklı mı? */
export function isDefaultOrder(available: string[], saved: string[]): boolean {
  if (saved.length === 0) return true;
  const applied = applyColumnOrder(available, saved);
  return applied.every((f, i) => f === available[i]);
}
