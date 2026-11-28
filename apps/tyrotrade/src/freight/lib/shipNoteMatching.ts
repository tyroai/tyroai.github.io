/**
 * Gemi planı NOTU ile FATURA arasındaki kurallar — demuraj sekmesinin
 * (`useVesselDemurrage`) tahmini tutarı.
 *
 * ⚠️ **DETENTION AYNI TARİFİN KOPYASINI TAŞIYOR** (`useVesselDetention`:
 * `SIDES`, `dropBilledNotes`, `firstLocalDate`, `inWindow`). İkisi ayrışmamalı:
 * aynı not iki sekmede iki farklı kuralla sayılırdı. Detention kancası bu
 * dosyaya bağlanınca kopya silinir.
 */

/** Not ile faturayı "aynı tutar" saymanın toleransı (USD). */
export const MATCH_TOLERANCE_USD = 1;

export interface NoteItem {
  usd: number;
  /** Dönem süzgecinin temeli (YYYY-MM-DD) — not için liman, fatura için fiş tarihi. */
  date: string | null;
  billed: boolean;
}

/**
 * Notun ait olduğu LİMAN tarafı ve o tarafın tarih zinciri. İlk dolu alan
 * kazanır.
 *
 * ⚠️ **NOTUN DÖNEMİ LİMAN TARİHİNDEN GELİR.** Notun faturası yok, yani
 * fişteki gibi bir tarih de yok; en yakın karşılık, tutarın doğduğu
 * limandaki olayın tarihi. Tahliye tarafı tahliye bitişi → varış, yükleme
 * tarafı yükleme bitişi → konşimento tarihi. Faturalı kısım FİŞİN tarihine
 * düşer.
 */
export const NOTE_SIDES = [
  {
    field: "mserp_trydemurragereasondesc",
    dates: ["mserp_tryloadenddate", "mserp_trydeparturedatebl"],
  },
  {
    field: "mserp_trydischargedemurragedesc",
    dates: ["mserp_trydischargeenddate", "mserp_arrivaldate"],
  },
] as const;

/**
 * Faturası kesilmiş notları düşürür. Önce tek tek: not, aynı projenin henüz
 * eşleşmemiş BİR faturasına eşitse ikisi eşleşir. Sonra toplam: kalan notun
 * tutarı kalan faturaların TOPLAMINA eşitse (parça parça faturalanmış) o da
 * düşer. İkisi de ±1 USD.
 */
export function dropBilledNotes(
  notes: NoteItem[],
  billed: { usd: number }[],
  onMatch: (usd: number) => void
): NoteItem[] {
  if (notes.length === 0 || billed.length === 0) return notes;
  const free = billed.map((b) => b.usd);
  const kept: NoteItem[] = [];
  for (const n of notes) {
    const i = free.findIndex(
      (usd) => !Number.isNaN(usd) && Math.abs(usd - n.usd) <= MATCH_TOLERANCE_USD
    );
    if (i >= 0) {
      free[i] = Number.NaN;
      onMatch(n.usd);
    } else {
      kept.push(n);
    }
  }
  const rest = free.filter((usd) => !Number.isNaN(usd));
  if (rest.length < 2) return kept;
  const restSum = rest.reduce((s, usd) => s + usd, 0);
  return kept.filter((n) => {
    if (Math.abs(n.usd - restSum) > MATCH_TOLERANCE_USD) return true;
    onMatch(n.usd);
    return false;
  });
}

/**
 * İlk dolu tarih alanını YEREL takvim gününe çevirir. D365 tarihleri UTC
 * olarak yerel gece yarısının üç saat gerisinde duruyor
 * (`2026-09-14T21:00:00Z` = 15 Eylül); ISO dizesinin ilk on karakterini
 * almak günü bir GERİ kaydırırdı.
 */
export function firstLocalDate(
  s: Record<string, unknown>,
  fields: readonly string[]
): string | null {
  for (const f of fields) {
    const v = s[f];
    const raw = (typeof v === "string" ? v : v == null ? "" : String(v)).trim();
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000) continue;
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }
  return null;
}

/**
 * Tarihi olmayan kalem YALNIZ "tüm zamanlar"da görünür: hangi döneme ait
 * olduğunu bilmediğimiz bir tutarı bir döneme yazmak o dönemi yanlış yapardı.
 */
export function inWindow(
  date: string | null,
  from: string | null,
  to: string | null
): boolean {
  if (!from || !to) return true;
  if (!date) return false;
  return date >= from && date <= to;
}
