import { requestGraphScopes } from "@/lib/graph"

export const MAIL_SEND_SCOPES = ["Mail.Send"]

export function toRecipients(list) {
  return (list ?? [])
    .filter((p) => p.address)
    .map((p) => ({ emailAddress: { address: p.address, name: p.name || undefined } }))
}

export function unresolvedRecipients(list) {
  return (list ?? []).filter((p) => !p.address).map((p) => p.name)
}

export async function sendWithConsent(instance, account, send) {
  const res = await send()
  if (res.ok || res.reason !== "denied") return res
  const granted = await requestGraphScopes(instance, account, MAIL_SEND_SCOPES)
  return granted ? send() : res
}
