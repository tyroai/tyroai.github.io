export class SelfServiceError extends Error {
  constructor(kind, detail) {
    super(detail || kind)
    this.kind = kind
  }
}
