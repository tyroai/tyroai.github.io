export type RequestKind = "leave" | "advance" | "expense"

export interface ErpPlan {
  ok?: boolean
  errors?: unknown[]
  record?: unknown
  [key: string]: unknown
}

export interface RequestFormLike {
  values?: unknown
  expense: { rows?: unknown }
  head?: unknown
  defaultTitle?: string
}

export interface ErpPartial {
  number: string | null
  lines: number
  workflow: boolean
}

export interface ErpErrorSummary {
  kind: string
  message: string
  code: string | null
  retryAfterMs?: number | null
}

export interface ErpResult {
  kind: RequestKind
  number?: string | null
  failedFiles?: { name: string; reason: string }[]
  partial?: ErpPartial
}

export type ErpOutcome =
  | { phase: "done"; result: ErpResult }
  | { phase: "fallback" }
  | { phase: "partial"; error: ErpErrorSummary; partial: ErpPartial }
  | { phase: "error"; error: ErpErrorSummary; partial: null }

export type ErpSubmitState =
  ErpOutcome | { phase: "invalid" | "confirm" | "writing"; [key: string]: unknown }

export type CloseStep = { type: "stay" } | { type: "done"; result: ErpResult } | { type: "reset" }

export interface ErpRequest {
  kind: RequestKind
  plan: ErpPlan
  files?: File[]
  uploader?: string
}

export type ErpCreate = (
  entitySet: string,
  body: unknown,
  options?: { select?: string | null },
) => Promise<{ record?: Record<string, unknown> | null }>

export interface ErpEffects {
  create?: ErpCreate
  toBase64?: (file: File) => Promise<string>
  onStep?: (step: string, n: number, total: number) => void
  fallback?: (() => unknown) | null
  markSent?: () => void
  deleteDraft?: () => void
}

export interface ErpErrorLike {
  kind?: string
  message?: string
  code?: string | null
  retryAfterMs?: number | null
  partial?: ErpPartial | null
}
