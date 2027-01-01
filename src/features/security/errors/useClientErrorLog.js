import { useCallback, useEffect, useRef, useState } from "react"
import { tyroCall } from "@/lib/tyroService"
import { toRow } from "./errorsModel"

/**
 * Hata kaydı listesi, görevliden (`api/tyro` › errors, yalnız uygulama yöneticisi). Sekme açılınca
 * ve aralık (`day` son 24 saat · `all`) değişince bir kez okunur; otomatik yenileme yok.
 * `remove(ids)`: seçilenleri siler, silinenleri listeden çıkarır.
 */
export function useClientErrorLog(range) {
  const [state, setState] = useState({ status: "idle", rows: [], more: false, error: null })
  const seq = useRef(0)

  const load = useCallback(async () => {
    const mine = ++seq.current
    setState((s) => ({ ...s, status: "loading", error: null }))
    try {
      const out = await tyroCall("errors", undefined, {
        query: range === "all" ? { range: "all" } : {},
      })
      if (mine !== seq.current) return
      const rows = Array.isArray(out.value) ? out.value.map(toRow) : []
      setState({ status: "ready", rows, more: out.more === true, error: null })
    } catch (error) {
      if (mine !== seq.current) return
      setState((s) => ({ ...s, status: "error", error }))
    }
  }, [range])

  useEffect(() => {
    load()
  }, [load])

  const remove = useCallback(async (ids) => {
    const out = await tyroCall("errors-delete", { ids })
    const failed = new Set(Array.isArray(out.failed) ? out.failed : [])
    const gone = new Set(ids.filter((id) => !failed.has(id)))
    setState((s) => ({ ...s, rows: s.rows.filter((r) => !gone.has(r.id)) }))
    return { deleted: gone.size, failed: failed.size }
  }, [])

  return { ...state, reload: load, remove }
}
