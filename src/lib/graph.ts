import type { AccountInfo, IPublicClientApplication } from "@azure/msal-browser"
import type { ThrownLike } from "@/lib/errorCause"
import { ensureMsalInitialized } from "@/lib/msal"
import { isSessionExpired } from "@/lib/sessionHealth"
import { graphRequest } from "@/lib/graphRequest"
import type {
  GraphRequestOptions,
  GraphResult,
  MsalAccount,
  MsalInstance,
} from "@/lib/graphRequest"

export { CONSENT_CODES, GRAPH_BASE, STATUS, graphRequest, tokenDenied } from "@/lib/graphRequest"
export type {
  GraphFailure,
  GraphMethod,
  GraphRead,
  GraphReady,
  GraphRequestOptions,
  GraphResult,
  GraphStatus,
  MsalAccount,
  MsalInstance,
} from "@/lib/graphRequest"

type Opts<K extends keyof GraphRequestOptions> = Pick<GraphRequestOptions, "path" | "scopes" | K>

export interface GraphDateTime {
  dateTime?: string | null
  timeZone?: string | null
}


export function graphGet<T = unknown>(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, headers, retry, quiet, expect }: Opts<"headers" | "retry" | "quiet" | "expect">,
): Promise<GraphResult<T>> {
  return graphRequest<T>(instance, account, { path, scopes, headers, retry, quiet, expect })
}

export function graphGetBlob(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, quiet }: Opts<"quiet">,
): Promise<GraphResult<never>> {
  return graphRequest(instance, account, { path, scopes, read: "blob", quiet })
}

export function graphPost<T = unknown>(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, body, retry, quiet }: Opts<"body" | "retry" | "quiet">,
): Promise<GraphResult<T>> {
  return graphRequest<T>(instance, account, { method: "POST", path, scopes, body, retry, quiet })
}

export function graphPostNoContent(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, body }: Opts<"body">,
): Promise<GraphResult<never>> {
  return graphRequest(instance, account, { method: "POST", path, scopes, body, read: "none" })
}

export function graphPatch<T = unknown>(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, body, headers, retry }: Opts<"body" | "headers" | "retry">,
): Promise<GraphResult<T>> {
  const opts: GraphRequestOptions = {
    method: "PATCH",
    path,
    scopes,
    body,
    headers,
    retry,
    read: "jsonOrNull",
  }
  return graphRequest<T>(instance, account, opts)
}

export function graphDelete(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes, retry }: Opts<"retry">,
): Promise<GraphResult<null>> {
  return graphRequest(instance, account, { method: "DELETE", path, scopes, retry, read: "null" })
}

export function graphGetBinary(
  instance: MsalInstance,
  account: MsalAccount,
  { path, scopes }: Opts<never>,
): Promise<GraphResult<ArrayBuffer>> {
  return graphRequest<ArrayBuffer>(instance, account, { path, scopes, read: "arrayBuffer" })
}

export async function requestGraphScopes(
  instance: IPublicClientApplication,
  account: AccountInfo | undefined,
  scopes: string[],
): Promise<boolean> {
  if (isSessionExpired()) {
    const { reconnectSession } = await import("@/lib/reconnect")
    await reconnectSession(instance)
    return false
  }
  try {
    await ensureMsalInitialized()
    await instance.acquireTokenPopup({ scopes, account })
    return true
  } catch (error) {
    const err = error as ThrownLike | null | undefined
    const code = err?.errorCode ?? ""
    if (code === "popup_window_error" || code === "empty_window_error") {
      try {
        await instance.acquireTokenRedirect({ scopes, account })
        return false
      } catch (redirectError) {
        const redirectErr = redirectError as ThrownLike | null | undefined
        console.warn(
          "[graph] redirect consent failed:",
          redirectErr?.errorCode ?? redirectErr?.message,
        )
        return false
      }
    }
    console.warn(
      `[graph] interactive consent for ${scopes.join(", ")} failed:`,
      code || err?.message,
    )
    return false
  }
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

export function parseGraphDateTime(value: GraphDateTime | null | undefined): Date | null {
  if (!value?.dateTime) return null
  const raw = value.dateTime
  const isUtc = (value.timeZone ?? "").toUpperCase() === "UTC"
  const d = new Date(isUtc && !/[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? `${raw}Z` : raw)
  return Number.isNaN(d.getTime()) ? null : d
}
