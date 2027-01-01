/**
 * Listedeki işlemin (sil · düzenle · onaya gönder) hatası için Türkçe açıklama anahtarı.
 * Görevli nedeni `code`a ekler ("HTTP 422 · HTTP 404 · not-found", "HTTP 403 · owner").
 * Eşleşme yoksa `null`: ekranda ERP'nin kendi cümlesi kalır (teşhisin tek kaynağı).
 */
export type V2Failure = "obo" | "timeout" | "notFound" | "state"

export function v2Failure(
  code: string | null | undefined,
  message?: string | null,
): V2Failure | null {
  const c = code ?? ""
  // Kimlik belgesi alınamadı ("auth", HTTP 401): istek ERP'ye gitmedi, çaresi aynı.
  if (/\bobo\b|\bHTTP 401\b/.test(c) || message === "auth") return "obo"
  if (/\btimeout\b/.test(c)) return "timeout"
  // Kayıt kişinin taslak listesinde yok (silinmiş ya da başka şirkette) ya da ERP'de bulunamadı.
  if (/\bnot-found\b|\bowner\b/.test(c) || /no resources were found/i.test(message ?? ""))
    return "notFound"
  // Kayıt artık taslak değil: bu arada onaya gitmiş ya da işlenmiş.
  if (/\bstate\b/.test(c)) return "state"
  return null
}
