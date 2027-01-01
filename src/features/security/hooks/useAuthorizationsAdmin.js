import { useMemo, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import {
  bumpRequestCount,
  useAuthorizationData,
  useIsAppAdmin,
  useMyAuthorizationRow,
  UNKNOWN,
} from "@/hooks/useAuthorizations"
import {
  approveRequest,
  createAuthorization,
  deleteAuthorization,
  deleteRequest,
  DV_DUPLICATE_UPN,
  setAuthorizationAdmin,
  setRequestAdminNote,
  setRequestCompleted,
  updateAuthorizedApps,
  updateAuthorizationUpn,
} from "@/lib/authorizations"
import { DV_FORBIDDEN, DV_SESSION_EXPIRED } from "@/lib/dataverse"
import { errorCause } from "@/lib/errorCause"
import { isMsalConfigured, msalInstance } from "@/lib/msal"
import { catalogNameKey } from "@/lib/agentName"
import { withCatalogNames } from "@/features/security/lib/requestNames"

function useCatalogAppNames() {
  const { allAgents, allAiApps } = useConfig()
  return useMemo(() => {
    const names = []
    for (const list of [allAgents, allAiApps]) {
      for (const item of list ?? []) {
        const n = (item?.name ?? "").trim()
        if (n) names.push(n)
      }
    }
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b))
  }, [allAgents, allAiApps])
}

export function useAuthorizationsAdmin() {
  const { t } = useLocale()
  const isAdmin = useIsAppAdmin()
  const { detail: gateDetail } = useMyAuthorizationRow()
  const allowed = isAdmin === true
  const {
    status,
    authorizations,
    requests: rawRequests,
    error,
    fetchedAt,
    reload,
  } = useAuthorizationData(allowed)

  const catalog = useCatalogAppNames()
  const { allBusinessApps } = useConfig()
  const known = useMemo(() => {
    const keys = new Set(catalog.map(catalogNameKey))
    const business = new Set((allBusinessApps ?? []).map((x) => catalogNameKey(x?.name)))
    return {
      has: (name) => keys.has(catalogNameKey(name)) || business.has(catalogNameKey(name)),
      isBusiness: (name) => business.has(catalogNameKey(name)),
    }
  }, [catalog, allBusinessApps])

  const requests = useMemo(
    () =>
      withCatalogNames(rawRequests, [
        ...catalog,
        ...(allBusinessApps ?? []).map((x) => x?.name ?? ""),
      ]),
    [rawRequests, catalog, allBusinessApps],
  )

  const [draft, setDraft] = useState({ id: null, apps: [] })
  const [busyId, setBusyId] = useState(null)
  const [writeError, setWriteError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [noteDraft, setNoteDraft] = useState({ id: null, text: "" })
  const [newRow, setNewRow] = useState(null)
  const [confirmDeleteAuth, setConfirmDeleteAuth] = useState(null)
  const [upnDraft, setUpnDraft] = useState({ id: null, text: "" })

  const myUpn = (
    (isMsalConfigured ? (msalInstance.getActiveAccount()?.username ?? "") : "") || ""
  ).toLowerCase()

  async function run(id, fn) {
    setBusyId(id)
    setWriteError(null)
    try {
      await fn()
      await reload()
      bumpRequestCount()
    } catch (err) {
      setWriteError(err)
    } finally {
      setBusyId(null)
    }
  }

  const saveApps = (row) =>
    run(row.id, async () => {
      await updateAuthorizedApps(row.id, draft.apps)
      setDraft({ id: null, apps: [] })
    })

  const toggleAdmin = (row) => run(row.id, () => setAuthorizationAdmin(row.id, !row.isAdmin))

  const toggleCompleted = (row) => run(row.id, () => setRequestCompleted(row.id, !row.isCompleted))

  const approve = (row) =>
    run(row.id, () => approveRequest({ upn: row.upn, app: row.app, requestId: row.id }))

  const removeRequest = (row) =>
    run(row.id, async () => {
      await deleteRequest(row.id)
      setConfirmDelete(null)
    })

  const isSelf = (row) => row.upn.trim().toLowerCase() === myUpn
  const canDelete = (row) => !isSelf(row)

  const canEditUpn = (row) => !isSelf(row)

  const removeAuthorization = (row) => {
    if (!canDelete(row)) return Promise.resolve()
    return run(row.id, async () => {
      await deleteAuthorization(row.id)
      setConfirmDeleteAuth(null)
    })
  }

  const saveNewRow = () =>
    run("new", async () => {
      await createAuthorization({
        upn: newRow.upn,
        apps: newRow.apps,
        isAdmin: newRow.isAdmin,
      })
      setNewRow(null)
    })

  const saveUpn = (row) => {
    if (!canEditUpn(row)) return Promise.resolve()
    return run(row.id, async () => {
      await updateAuthorizationUpn(row.id, upnDraft.text)
      setUpnDraft({ id: null, text: "" })
    })
  }

  const saveAdminNote = (row) =>
    run(row.id, async () => {
      await setRequestAdminNote(row.id, noteDraft.text)
      setNoteDraft({ id: null, text: "" })
    })

  const shownError = writeError ?? error
  const errorKey =
    shownError?.code === DV_SESSION_EXPIRED
      ? "authz.error.session"
      : shownError?.code === DV_FORBIDDEN
        ? "authz.error.forbidden"
        :
          shownError?.code === DV_DUPLICATE_UPN
          ? "authz.error.duplicate"
          : "authz.error.generic"

  const gateKey =
    isAdmin === undefined
      ? "authz.gate.pending"
      : isAdmin === UNKNOWN
        ? "authz.gate.unknown"
        : "authz.gate.denied"
  const gateState =
    isAdmin === undefined
      ? "pending"
      : isAdmin === UNKNOWN
        ? "unknown"
        : isAdmin === true
          ? "yes"
          : "no"

  const causeOf = (e) => (e && e.code !== DV_DUPLICATE_UPN ? errorCause("dataverse", e) : null)

  return {
    t,
    allowed,
    gateKey,
    gateState,
    gateDetail: gateState === "unknown" ? gateDetail : null,
    errorDetail: causeOf(shownError),
    writeDetail: causeOf(writeError),
    status,
    authorizations,
    requests,
    error: shownError,
    errorKey,
    writeError,
    writeErrorKey:
      writeError?.code === DV_DUPLICATE_UPN
        ? "authz.error.duplicate"
        : writeError?.code === DV_SESSION_EXPIRED
          ? "authz.error.session"
          : writeError?.code === DV_FORBIDDEN
            ? "authz.error.forbidden"
            : "authz.error.generic",
    fetchedAt,
    reload,
    catalog,
    known,
    draft,
    setDraft,
    noteDraft,
    setNoteDraft,
    busyId,
    myUpn,
    saveApps,
    saveAdminNote,
    newRow,
    setNewRow,
    saveNewRow,
    canDelete,
    canEditUpn,
    removeAuthorization,
    confirmDeleteAuth,
    setConfirmDeleteAuth,
    upnDraft,
    setUpnDraft,
    saveUpn,
    toggleAdmin,
    toggleCompleted,
    approve,
    removeRequest,
    confirmDelete,
    setConfirmDelete,
  }
}
