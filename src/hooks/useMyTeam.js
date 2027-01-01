import { useCallback, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useManagerReports, useMyDirectReports } from "@/hooks/useMyDirectReports"
import { useMyManagerState } from "@/hooks/useMyManager"
import { useErpTeam } from "@/hooks/useErpTeam"
import { STATUS } from "@/lib/graph"
import { buildTeam, teamCounts, teamStatus } from "@/lib/teamCircle"

const EMPTY = []
const NO_PEERS = { status: STATUS.ready, people: EMPTY }
const PARTS = ["reports", "manager", "peers"]

function selfOf(account) {
  const claims = account?.idTokenClaims ?? {}
  const ids = [
    account?.localAccountId,
    claims.oid,
    String(account?.homeAccountId ?? "").split(".")[0],
  ]
  const addresses = [account?.username, claims.preferred_username, claims.upn, claims.email]
  const join = (list) => [...new Set(list.map((v) => String(v ?? "").trim()).filter(Boolean))]
  return { ids: join(ids).join(" "), addresses: join(addresses).join(" ") }
}

export function useMyTeam(enabled = true) {
  const { accounts } = useMsal()
  const { ids, addresses } = selfOf(accounts[0])
  const [attempt, setAttempt] = useState(0)
  const erp = useErpTeam(enabled, attempt)
  const entra = enabled && erp?.source === "none"
  const mgr = useMyManagerState(entra, attempt)
  const reports = useMyDirectReports(entra, attempt)
  const managerKnown = mgr.status === STATUS.ready
  const peersState = useManagerReports(managerKnown ? mgr.managerId : null, entra, attempt)
  const peers = !managerKnown
    ? { status: mgr.status, people: EMPTY }
    : mgr.managerId
      ? peersState
      : NO_PEERS

  const reportList = reports.status === STATUS.ready ? reports.people : EMPTY
  const manager = managerKnown ? mgr.member : null
  const peerList = peers.status === STATUS.ready ? peers.people : EMPTY
  const entraPeople = useMemo(
    () =>
      buildTeam({
        reports: reportList,
        manager,
        peers: peerList,
        self: { ids: ids.split(" "), addresses: addresses.split(" ") },
      }),
    [reportList, manager, peerList, ids, addresses],
  )

  const entraState = useMemo(
    () => teamStatus({ reports: reports.status, manager: mgr.status, peers: peers.status }),
    [reports.status, mgr.status, peers.status],
  )
  const erpState = useMemo(() => {
    if (!erp) return { status: "loading", failed: EMPTY }
    if (erp.source === "none") return null
    return { status: erp.status, failed: erp.status === STATUS.ready ? EMPTY : PARTS }
  }, [erp])
  const state = erpState ?? entraState
  const people = erpState ? (erp?.people ?? EMPTY) : entraPeople
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return useMemo(
    () => ({ ...state, people, counts: teamCounts(people), retry }),
    [state, people, retry],
  )
}
