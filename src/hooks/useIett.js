import { useSyncExternalStore } from "react"
import { getIett, subscribeIett } from "@/lib/iett/iettStore"

/** İETT deposunun anlık durumu (kart, başlık etiketi ve Denetim Merkezi aynı kaynaktan). */
export const useIett = () => useSyncExternalStore(subscribeIett, getIett, getIett)
