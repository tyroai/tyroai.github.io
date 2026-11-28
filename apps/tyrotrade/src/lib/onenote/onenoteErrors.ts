/**
 * OneNote sayfa listesinin neden okunamadığını ekranda anlatılacak sınıfa çevirir. `detail`,
 * `graphRequest`in kişisel veri içermeyen nedeni: "400 20266" (HTTP durumu · Graph hata kodu),
 * "network" ya da zincir ("400 20266 → 500"). Kodlar Microsoft'un OneNote hata kodları sayfasından.
 * Saf: testli (`tests/unit/onenoteErrors.test.ts`).
 */

export type OneNoteFailureKind = "tooBig" | "busy" | "drive" | "network" | "other"

// Hesabın kendisi büyük ya da yavaş: çok bölüm · kütüphanede çok öğe · kaynak tüketimi · zaman aşımı.
const TOO_BIG = new Set(["20266", "10008", "10013", "30103", "504", "408", "timeout"])
// OneDrive for Business: hazırlanıyor · hazır değil · lisans yok · kota dolu · hesap askıda.
const DRIVE = new Set(["30105", "30106", "30108", "30101", "30104"])
// Geçici yoğunluk: kısıtlama, sunucu meşgul, servis yok.
const BUSY = new Set(["429", "503", "20166", "10003", "10007", "10002", "10015", "10014"])

/**
 * Zincirdeki ilk eşleşen sınıf; öncelik büyük hesap (süre sınırı dahil), OneDrive, yoğunluk, ağ.
 * Tanınmayan: `other`.
 */
export function failureKind(detail: string | undefined | null): OneNoteFailureKind {
  const codes: string[] = String(detail ?? "").match(/\d{3,5}|timeout|network/g) ?? []
  if (codes.some((c) => TOO_BIG.has(c))) return "tooBig"
  if (codes.some((c) => DRIVE.has(c))) return "drive"
  if (codes.some((c) => BUSY.has(c))) return "busy"
  if (codes.includes("network")) return "network"
  return "other"
}

/** Hesap büyüklüğü kodları: sade sorgu aynı hatayı verir, çare bölüm bölüm okumak. */
export const BIG_ACCOUNT_CODES: ReadonlySet<string> = new Set(["20266", "10008", "10013", "30103"])
