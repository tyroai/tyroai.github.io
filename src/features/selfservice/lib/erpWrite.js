export class ErpWriteError extends Error {
  constructor(kind, message, code = null) {
    super(message)
    this.kind = kind
    this.code = code
  }
}

export const isSessionLost = (e) =>
  e?.kind === "auth" || (/\bobo\b/.test(e?.code ?? "") && /token missing/.test(e?.message ?? ""))
