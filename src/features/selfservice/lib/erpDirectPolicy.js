import { audienceAllows } from "@/lib/audience"

export const ERP_DIRECT = Object.freeze({
  enabled: true,
  audience: "*",
  kinds: Object.freeze(["leave", "expense"]),
})

export function erpDirectFor(kind, upn, policy = ERP_DIRECT, isAppAdmin = undefined) {
  return (
    policy.enabled === true &&
    policy.kinds.includes(kind) &&
    audienceAllows(policy.audience, { upn, isAppAdmin })
  )
}
