import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { ensureMsalInitialized, isMsalConfigured } from "@/lib/msal"


const GRAPH_ME_CHAIN =
  "https://graph.microsoft.com/v1.0/me" +
  "?$select=id,userPrincipalName,mail" +
  "&$expand=manager($levels=max;$select=id,displayName,userPrincipalName,mail)"

const SCOPE_LADDER = ["User.Read.All", "User.ReadBasic.All"]

async function fetchChainWithAnyScope(instance, account, debug) {
  let lastError = "hiçbir izin denenemedi"
  for (const scope of SCOPE_LADDER) {
    let token
    try {
      const resp = await instance.acquireTokenSilent({ scopes: [scope], account })
      token = resp.accessToken
    } catch (err) {
      lastError = `${scope}: token alınamadı (${err?.errorCode ?? err?.name ?? "hata"})`
      if (debug) console.warn(`[useIsUnderManager] ${lastError}`)
      continue
    }
    const res = await fetch(GRAPH_ME_CHAIN, {
      headers: {
        Authorization: `Bearer ${token}`,
        ConsistencyLevel: "eventual",
      },
    })
    if (res.ok) {
      if (debug) console.info(`[useIsUnderManager] zincir okundu — izin: ${scope}`)
      return { me: await res.json(), scope }
    }
    const body = await res.text().catch(() => "")
    lastError = `${scope}: Graph ${res.status} ${body.slice(0, 200)}`
    if (debug) console.warn(`[useIsUnderManager] ${lastError}`)
  }
  return { error: lastError }
}

const MAX_DEPTH = 25

const chainCache = new Map()

export function clearManagerChainCache() {
  chainCache.clear()
}

function authDebugEnabled() {
  if (import.meta.env.DEV) return true
  if (typeof window === "undefined") return false
  const param = new URLSearchParams(window.location.search).get("authdebug")
  if (param === "1") window.sessionStorage.setItem("tyrotrade-auth-debug", "1")
  if (param === "0") window.sessionStorage.removeItem("tyrotrade-auth-debug")
  return window.sessionStorage.getItem("tyrotrade-auth-debug") === "1"
}

function collectChainKeys(me) {
  const keys = new Set()
  const add = (u) => {
    for (const v of [u?.id, u?.userPrincipalName, u?.mail]) {
      if (typeof v === "string" && v.trim()) keys.add(v.trim().toLowerCase())
    }
  }
  add(me)
  let node = me?.manager
  let depth = 0
  while (node && depth < MAX_DEPTH) {
    add(node)
    node = node.manager
    depth += 1
  }
  return keys
}

export function useIsUnderManager(targetKeys) {
  const { accounts, instance } = useMsal()
  const account = accounts[0]
  const targetSig = (targetKeys ?? []).join(",")

  const [result, setResult] = useState(() => {
    if (!isMsalConfigured || !account) return false
    const cached = chainCache.get(account.homeAccountId)
    if (!cached) return undefined
    return (targetKeys ?? []).some((k) => cached.has(k))
  })

  useEffect(() => {
    if (!isMsalConfigured || !account) {
      setResult(false)
      return
    }
    const keys = targetSig ? targetSig.split(",") : []
    if (!keys.length) {
      setResult(false)
      return
    }
    const cached = chainCache.get(account.homeAccountId)
    if (cached) {
      setResult(keys.some((k) => cached.has(k)))
      return
    }

    let cancelled = false
    const debug = authDebugEnabled()
    ;(async () => {
      try {
        await ensureMsalInitialized()
        const { me, error } = await fetchChainWithAnyScope(instance, account, debug)
        if (cancelled) return
        if (error) {
          if (debug) {
            console.warn(
              "[useIsUnderManager] yönetici zinciri okunamadı — zincire bağlı" +
                " yüzeyler (saniye kronometresi) kapalı kalır. Graph" +
                ` izinlerini kontrol et (${SCOPE_LADDER.join(" / ")}).` +
                ` Son hata: ${error}`,
            )
          }
          setResult(false)
          return
        }
        const chain = collectChainKeys(me)
        chainCache.set(account.homeAccountId, chain)
        const matched = keys.some((k) => chain.has(k))
        if (debug) {
          console.info("[useIsUnderManager] eşleşme:", matched)
          console.info("[useIsUnderManager] aranan (constants.js):", keys)
          console.info("[useIsUnderManager] zincirim:", [...chain])
          console.info(
            "[useIsUnderManager] yönetici sırası:",
            (function names(u, out = []) {
              let n = u?.manager
              while (n && out.length < MAX_DEPTH) {
                out.push(`${n.displayName ?? "?"} <${n.userPrincipalName ?? n.mail ?? "?"}>`)
                n = n.manager
              }
              return out
            })(me),
          )
        }
        setResult(matched)
      } catch (err) {
        if (debug) {
          console.warn(
            "[useIsUnderManager] beklenmeyen hata — fail-closed:",
            err?.errorCode ?? err?.name ?? err,
          )
        }
        if (!cancelled) setResult(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [account?.homeAccountId, targetSig])

  return result
}
