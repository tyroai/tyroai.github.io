/**
 * ERP yazımının hata sınıfı. Yazım GÖREVLİDEN (`erpLeaveService.ts` › `createViaService`, ADR 0014):
 * tarayıcı ERP'ye doğrudan yazmaz, tablo adlarını bilmez.
 */
export class ErpWriteError extends Error {
  /** `kind`: "denied" (yetki) · "rejected" (ERP reddetti — ileti ERP'nin) · "network" · "error". */
  constructor(kind, message, code = null) {
    super(message)
    this.kind = kind
    this.code = code
  }
}
