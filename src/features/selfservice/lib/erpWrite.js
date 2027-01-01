/**
 * ERP yazımının hata sınıfı. Yazım GÖREVLİDEN (`erpLeaveService.ts` › `createViaService`, ADR 0014):
 * tarayıcı ERP'ye doğrudan yazmaz, tablo adlarını bilmez.
 */
export class ErpWriteError extends Error {
  /** `kind`: "denied" (yetki; formu TYRO'ya devreder) · "refused" (taslak yolunda ERP'nin yetki reddi, devir yok) · "rejected" (ERP reddetti — ileti ERP'nin) · "network" · "slow" (ERP yavaş, kayıt yok) · "auth" (oturum düştü, istek ERP'ye gitmedi) · "error". */
  constructor(kind, message, code = null) {
    super(message)
    this.kind = kind
    this.code = code
  }
}

/**
 * Oturum düştüğü için istek ERP'ye hiç gitmedi mi: kimlik belgesi alınamadı ("auth") ya da kişi
 * adına yazma belgesi (OBO) gönderilemedi. OBO çevirisi görevlide düştüyse ("unavailable") sayılmaz.
 */
export const isSessionLost = (e) =>
  e?.kind === "auth" || (/\bobo\b/.test(e?.code ?? "") && /token missing/.test(e?.message ?? ""))
