import { useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { useFilesSearch } from "@/hooks/useFilesSearch"
import { FILES_PAGE } from "@/lib/filesPolicy"
import { mineRungFor, subscribeMineRung } from "@/lib/filesIdentity"
import { worstRecentFiles } from "@/dev/worstCase/files"

export function useRecentFiles({
  enabled,
  upn,
  mail,
  myRoot,
  nonce = 0,
  firstPage = FILES_PAGE.pageFirst,
} = {}) {
  const params = enabled ? { recent: true, sort: "modified", ...(upn ? { upn } : {}) } : null
  const res = useFilesSearch(params, { nonce, firstPage, identity: { mail, myRoot } })
  const rungNow = useMineRung()
  const mineRung = res.mineRung ?? rungNow
  const worst = import.meta.env.DEV && enabled ? worstRecentFiles(nonce) : null
  if (worst) return worst
  return {
    ...res,
    mineRung,
    oneDrive: mineRung === "onedrive",
    rung: mineRung === "onedrive" ? 2 : 1,
  }
}

export function useMineRung() {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  return useSyncExternalStore(
    subscribeMineRung,
    () => mineRungFor(account),
    () => null,
  )
}

export { mineRungFor, resetRecentFilesRung } from "@/lib/filesIdentity"
