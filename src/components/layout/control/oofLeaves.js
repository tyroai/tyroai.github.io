import { loadLeaveRecords } from "@/lib/leaveRecords"
import { isAbsence } from "@/lib/selfServiceNames"
import { COUNTED_IN_TOTALS, statusKind } from "@/lib/selfServiceStatus"

/**
 * Onaylı (ya da onaysız işlenmiş) izin kayıtları → `{ start, end }`; evden çalışma, dış görev düşer.
 * İzin listesi okunamadıysa (`null`) sonuç da `null`: "izin yok" değil "bilinmiyor".
 */
export function approvedSpans(leaves) {
  if (!Array.isArray(leaves)) return null
  return leaves
    .filter(
      (r) =>
        r?.start &&
        isAbsence(r) &&
        COUNTED_IN_TOTALS.includes(r.statusKind ?? statusKind(r.status)),
    )
    .map((r) => ({ start: r.start, end: r.end ?? r.start }))
}

/**
 * Otomatik yanıt için onaylı izinler — izin kayıtlarının ortak okumasından (`lib/leaveRecords`:
 * Self Servis'in tazesi ya da hafif okuma; izin formu hatırlatmasıyla aynı istek). Okunamazsa
 * `null`: soru sorulmaz — ERP'nin bir hatası "izin iptal" sanılıp kurulu yanıtın kaldırılması
 * önerilmesin; kutucuk elle kurmayı yine sunar.
 */
export function loadApprovedLeaves(account) {
  return loadLeaveRecords(account).then((leaves) => approvedSpans(leaves))
}
