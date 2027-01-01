import { useEffect, useState } from "react"
import { readV2Dimension } from "@/features/selfservice/v2/lib/v2Api"
import { SELF } from "@/lib/expenseHead"

export function dimensionOwner(form, alias) {
  const picked = String(form?.head?.owner ?? "")
  return picked && picked !== SELF && picked !== alias ? picked : ""
}

export function useOwnerDimension({ enabled, owner }) {
  const [state, setState] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    let live = true
    readV2Dimension(owner)
      .then((d) => live && setState({ ...d, owner }))
      .catch(() => live && setState(null))
    return () => {
      live = false
    }
  }, [enabled, owner])
  if (!enabled || !state || state.owner !== owner) return null
  return state.missing ? { missing: true, company: state.company, other: Boolean(owner) } : null
}
