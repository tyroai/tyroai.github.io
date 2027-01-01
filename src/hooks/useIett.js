import { useSyncExternalStore } from "react"
import { getIett, subscribeIett } from "@/lib/iett/iettStore"

export const useIett = () => useSyncExternalStore(subscribeIett, getIett, getIett)
