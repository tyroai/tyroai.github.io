import { useEffect } from "react"
import { useMsal } from "@azure/msal-react"
import { currentStickyPeek, setStickyPeek } from "@/lib/stickyCount"
import { readSnapshot } from "@/lib/snapshot"
import { PEEK_SNAPSHOT } from "@/lib/sticky/stickyStore"

const PEEK_MAX_AGE = 7 * 24 * 60 * 60 * 1000

export default function StickyTrayFace({ children }) {
  const { accounts } = useMsal()
  const who = accounts[0]?.homeAccountId ?? null

  useEffect(() => {
    if (currentStickyPeek()) return
    const saved = readSnapshot(PEEK_SNAPSHOT, who, { maxAgeMs: PEEK_MAX_AGE })
    if (saved) setStickyPeek(saved.value)
  }, [who])

  return children
}
