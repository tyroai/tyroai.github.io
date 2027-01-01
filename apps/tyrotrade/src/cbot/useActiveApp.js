import { useState } from "react"
import { SHARED_PATHS, appOf } from "@/lib/appScope"


export function useActiveApp(pathname) {
  const fromPath = appOf(pathname)
  const [last, setLast] = useState(fromPath)
  const shared = SHARED_PATHS.has(pathname)
  if (!shared && last !== fromPath) setLast(fromPath)
  return shared ? last : fromPath
}
