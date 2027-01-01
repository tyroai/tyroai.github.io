import { useMemo, useState } from "react"
import { senderGroups } from "./railModel"

export function useSenderGroups(personalPosts, live) {
  const next = useMemo(() => senderGroups(personalPosts), [personalPosts])
  const [kept, setKept] = useState(next)
  if (live && kept !== next) setKept(next)
  return live ? next : kept
}
