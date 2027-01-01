import { audienceAllows } from "@/lib/audience"

export const LEAVE_SERVICE = Object.freeze({
  enabled: true,
  audience: "*" as string | readonly string[],
})

type Policy = { enabled: boolean; audience: string | readonly string[] }

export function leaveServiceFor(
  upn: string | null | undefined,
  isAppAdmin: boolean | undefined = undefined,
  policy: Policy = LEAVE_SERVICE,
) {
  return policy.enabled === true && audienceAllows(policy.audience, { upn, isAppAdmin })
}
