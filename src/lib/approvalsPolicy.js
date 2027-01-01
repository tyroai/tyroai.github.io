/**
 * Onaylarım — ERP iş akışında kişiye düşen görevler (izin, masraf, iş avansı, rol
 * talebi): onayla, reddet, değişiklik iste, yönlendir; sana dönen talebini yeniden gönder ya da iptal et. Veri F&O'nun `TRYAIWorkflow*`
 * entity'lerinden (OData) gelir; işlem ERP'de kişinin kendi kullanıcısıyla yapılır (`runAs`).
 *
 * `source`: "erp" — görevli (`api/selfservice`) üzerinden gerçek veri; "mock" — örnek veri, ERP'ye
 * hiçbir şey yazılmaz. Herkese açık: liste kişinin kendi ERP kimliğiyle okunur, kimse başkasının
 * işini görmez (`api/lib/selfServiceApprovals.js`).
 */
export const APPROVALS_PATH = "/approvals"

export const APPROVALS = Object.freeze({
  enabled: true,
  audience: "*",
  source: "erp",
})
