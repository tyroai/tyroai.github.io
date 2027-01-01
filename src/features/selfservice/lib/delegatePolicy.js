import { audienceAllows } from "@/lib/audience"

export const DELEGATE = {
  enabled: true,
  audience: "*",
  mode: "chat",
  demo: false,
}

export function delegateFor(upn, isAppAdmin, policy = DELEGATE) {
  return policy.enabled === true && audienceAllows(policy.audience, { upn, isAppAdmin })
}
