import { useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { pickCompany, toCompany } from "@/lib/hrCompany"
import { readCompanyService } from "@/lib/hrService"
import { isMsalConfigured } from "@/lib/msal"
import { createSessionCache } from "@/lib/sessionCache"

/**
 * Kişinin şirketi İK görünümünden (`lib/hrCompany.js`: eşleşme kuralı ve ölçümü). Dönüş
 * `{ code, name }` ya da null — null'da çağıran Graph'ın değerini gösterir; hata ekrana çıkmaz.
 *
 * ⚠️ Yalnız bellekte, hesap ve kimlikle anahtarlı; çıkışta düşer (`lib/sessionCache`).
 * Okunamayan cevap önbelleğe yazılmaz (bir sonraki açılış yeniden sorar).
 */
// anahtar → { code, name } | null (yalnız tamamlanmış cevap)
const cache = createSessionCache({ name: "hrCompany" })

export function clearHrCompanyCache() {
  cache.clear()
}

/**
 * Kişinin şirketi — görevliden (numara ve adres görevlide bulunur; tarayıcı ERP'ye gitmez).
 * `personnel` biliniyorsa (Self Servis) eşleşmede o kullanılır. Görevli yoksa ya da okuyamadıysa
 * fırlatır — çağıran yakalar.
 */
export async function fetchHrCompany({ personnel = "", addresses = [] } = {}) {
  const srv = await readCompanyService(addresses)
  if (!srv) throw new Error("görevli · unavailable")
  return pickCompany(srv.rows.map(toCompany), {
    personnel: String(personnel ?? "").trim() || srv.personnel,
    addresses,
  })
}

function load(key, query) {
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  return cache.dedupe(key, (commit) =>
    fetchHrCompany(query)
      .then((value) => {
        commit(value)
        return value
      })
      .catch(() => null),
  )
}

/**
 * @param {{ personnel?: string, addresses?: string[], enabled?: boolean }} query
 * @returns {{ status: "idle" | "loading" | "ready", company: { code, name } | null }}
 */
export function useHrCompany({ personnel = "", addresses = [], enabled = true } = {}) {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const ids = useMemo(
    () =>
      [...new Set((addresses ?? []).filter(Boolean).map((a) => String(a).trim().toLowerCase()))]
        .filter(Boolean)
        .sort(),
    [addresses],
  )
  const number = String(personnel ?? "").trim()
  const key =
    enabled && isMsalConfigured && account && (number || ids.length)
      ? `${account.homeAccountId}|${number}|${ids.join(",")}`
      : null
  const [state, setState] = useState(null) // { key, value }

  // Yalnız anahtar değişince sorulur: adres dizisinin her çizimde yeni olması istek doğurmasın.
  useEffect(() => {
    if (!key || cache.has(key)) return undefined
    let alive = true
    const [, p, joined] = key.split("|")
    load(key, { personnel: p, addresses: joined ? joined.split(",") : [] }).then(
      (value) => alive && setState({ key, value }),
    )
    return () => {
      alive = false
    }
  }, [key])

  if (!key) return { status: "idle", company: null }
  if (cache.has(key)) return { status: "ready", company: cache.get(key) }
  return state?.key === key
    ? { status: "ready", company: state.value }
    : { status: "loading", company: null }
}
