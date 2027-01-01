import { useSyncExternalStore } from "react"
import { getPeopleFilter, subscribePeopleFilter } from "@/lib/findScope"

export const usePeopleFilter = () => useSyncExternalStore(subscribePeopleFilter, getPeopleFilter)
