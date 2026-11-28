/** Self Servis okumasının hatası: `kind` "denied" (yetki yok) · "error" (öteki); mesaj ekrandaki kod. */
export class SelfServiceError extends Error {
  constructor(kind, detail) {
    super(detail || kind)
    this.kind = kind
  }
}
