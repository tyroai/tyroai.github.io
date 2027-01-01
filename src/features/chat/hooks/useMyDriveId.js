import { clearMyDriveCache, useMyDrive } from "@/hooks/useMyDrive"
import { onSessionClear } from "@/lib/sessionCache"

export function clearMyDriveIdCache() {
  clearMyDriveCache()
}
onSessionClear(clearMyDriveIdCache)

export function useMyDriveId() {
  return useMyDrive().id
}
