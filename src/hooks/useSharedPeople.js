import { useSyncExternalStore } from "react"
import {
  readSharedCalendars,
  subscribeSharedCalendars,
  writeSharedCalendars,
} from "@/lib/sharedCalendars"
import { worstSharedPeople } from "@/dev/worstCase/calendarEvents"

const NONE = []

export function useSharedPeople() {
  const people = useSyncExternalStore(subscribeSharedCalendars, readSharedCalendars, () => NONE)
  const worst = import.meta.env.DEV ? worstSharedPeople() : null
  return [worst ?? people, writeSharedCalendars]
}
