import { useSyncExternalStore } from "react"
import { draftKinds, subscribeDrafts } from "@/lib/requestDrafts"

const none = () => ""

export const useDraftKinds = () => useSyncExternalStore(subscribeDrafts, draftKinds, none)
