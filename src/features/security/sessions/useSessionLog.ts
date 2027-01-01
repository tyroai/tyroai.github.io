import { useCallback, useEffect, useRef, useState } from "react"
import { tyroCall } from "@/lib/tyroService"
import { toRow, type SessionRow } from "./sessionsModel"

export type SessionRange = "day" | "week" | "month"

interface Loaded {
  /** Satırların ait olduğu aralık: istenen aralıktan farklıysa okuma sürüyor. */
  range: SessionRange | null
  ok: boolean
  rows: SessionRow[]
  more: boolean
  busy: boolean
}

type Result = { ok: true; rows: SessionRow[]; more: boolean } | { ok: false }

async function readSessions(range: SessionRange): Promise<Result> {
  try {
    const out = (await tyroCall("sessions", undefined, { query: { range } })) as {
      value?: Record<string, unknown>[]
      more?: boolean
    }
    const rows = Array.isArray(out.value) ? out.value.map(toRow) : []
    return { ok: true, rows, more: out.more === true }
  } catch {
    return { ok: false }
  }
}

/**
 * Oturum listesi, görevliden (`api/tyro` › sessions, yalnız uygulama yöneticisi). Sekme açılınca
 * ve aralık değişince bir kez okunur; otomatik yenileme yok (Hata kaydı ile aynı). Okuma sürerken
 * eldeki satırlar kalır; "yükleniyor" istenen aralıkla eldekinin farkından çıkar.
 */
export function useSessionLog(range: SessionRange) {
  const [loaded, setLoaded] = useState<Loaded>({
    range: null,
    ok: true,
    rows: [],
    more: false,
    busy: false,
  })
  const seq = useRef(0)

  const load = useCallback((r: SessionRange) => {
    const mine = ++seq.current
    void readSessions(r).then((res) => {
      if (mine !== seq.current) return
      setLoaded((s) =>
        res.ok
          ? { range: r, ok: true, rows: res.rows, more: res.more, busy: false }
          : { ...s, range: r, ok: false, busy: false },
      )
    })
  }, [])

  useEffect(() => load(range), [range, load])

  const reload = useCallback(() => {
    setLoaded((s) => ({ ...s, busy: true }))
    load(range)
  }, [range, load])

  const status = loaded.busy || loaded.range !== range ? "loading" : loaded.ok ? "ready" : "error"
  return { status, rows: loaded.rows, more: loaded.more, reload }
}
