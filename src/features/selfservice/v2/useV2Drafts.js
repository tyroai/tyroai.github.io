import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { forgetDrafts, lastDrafts, readDrafts } from "@/features/selfservice/v2/lib/draftsCache"
import { V2_DRAFTS_EVENT } from "@/features/selfservice/v2/lib/v2Writer"
import { rememberDrafts } from "@/features/selfservice/v2/lib/v2Recover"
import { worstV2Drafts } from "@/dev/worstCase/selfServiceV2"

// Silinen satırın kapanma hareketi (`RecordRow`): kayıt listeden ancak bittikten sonra düşer.
export const LEAVE_MS = 240
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Kişinin gönderilmemiş taslakları (v2 görevlisi). Formdan yeni taslak yazılınca, sekmeye dönülünce
 * ve her işlemden sonra yeniden okunur. `run(anahtar, iş, sonra?)` → `{ ok, message? }`: işlem
 * sürerken `busy` o anahtar; düşerse ERP'nin cümlesi `message`te, liste olduğu gibi kalır.
 * `sonra.done`: iş bitince, liste değişmeden önce (açık kayıt penceresini kapatır).
 * `sonra.gone` (silinen taslak): satır `leaving`e girip kapanır, sonra `gone`a — sayfanın listesi
 * tazelenene kadar gizli. `sonra.sent` (onaya giden kayıt): `sent`e girer, ekranda hemen "İncelemede"
 * olur (`v2Merge.ts`).
 *
 * Sayfaya dönüşte son okunan taslaklar hemen gelir (`draftsCache`), tazesi arkada okunur. `via`:
 * okumanın yolu (`setV2Via`); iki yolun listesi karışmaz.
 */
export function useV2Drafts(via = "") {
  const { accounts } = useMsal()
  const owner = accounts[0] ? `${via}|${accounts[0].homeAccountId}` : null
  const [state, setState] = useState(() => {
    const data = lastDrafts(owner)
    return { status: data ? "ready" : "loading", data, error: null }
  })
  const [busy, setBusy] = useState(null)
  const [gone, setGone] = useState([])
  const [leaving, setLeaving] = useState([])
  const [sent, setSent] = useState([])
  // Başarılı her işlemde artar: sayfa kendi listesini (ERP) sessizce tazeler.
  const [changes, setChanges] = useState(0)
  const live = useRef(true)

  // Aynı anda gelen tazeleme istekleri (işlem sonrası + olay + sekmeye dönüş) tek okumada birleşir;
  // okuma sürerken gelen istek, sonrasında bir kez daha okutur (yazımdan sonraki hâl kaçmasın).
  const inflight = useRef(null)
  const again = useRef(false)
  const reload = useCallback(() => {
    if (inflight.current) {
      again.current = true
      return inflight.current
    }
    const read = async () => {
      do {
        again.current = false
        try {
          const data = await readDrafts(owner)
          // Zaman aşımında yeni kayıt yalnız bunların dışında aranır (`v2Recover.ts`).
          rememberDrafts(data)
          if (live.current) setState({ status: "ready", data, error: null })
        } catch (e) {
          if (live.current)
            setState((s) => ({
              ...s,
              status: s.data ? "ready" : "error",
              error: e?.message || "error",
            }))
        }
      } while (again.current && live.current)
      inflight.current = null
    }
    inflight.current = read()
    return inflight.current
  }, [owner])

  useEffect(() => {
    live.current = true
    reload()
    const onFocus = () => document.visibilityState === "visible" && reload()
    window.addEventListener(V2_DRAFTS_EVENT, reload)
    document.addEventListener("visibilitychange", onFocus)
    return () => {
      live.current = false
      window.removeEventListener(V2_DRAFTS_EVENT, reload)
      document.removeEventListener("visibilitychange", onFocus)
    }
  }, [reload])

  const run = useCallback(
    async (key, job, after = {}) => {
      setBusy(key)
      try {
        await job()
        forgetDrafts()
        // Açık kayıt penceresi kayıt listeden düşmeden kapansın ("kayıt bulunamadı" bir an görünmesin).
        after.done?.()
        if (after.gone) {
          if (after.id != null && !reduced()) {
            setLeaving((l) => [...l, after.id])
            await new Promise((r) => setTimeout(r, LEAVE_MS))
          }
          setGone((g) => [...g, after.gone])
        }
        if (after.sent) setSent((s) => [...s, after.sent])
        setChanges((n) => n + 1)
        await reload()
        return { ok: true }
      } catch (e) {
        // Zaman aşımına düşen yazım ERP'de olmuş olabilir: eski liste dönüşte gösterilmez.
        forgetDrafts()
        return {
          ok: false,
          message: e?.message || "error",
          code: e?.code ?? null,
          kind: e?.kind ?? null,
          retryAfterMs: e?.retryAfterMs ?? null,
        }
      } finally {
        setBusy(null)
      }
    },
    [reload],
  )

  // DEV: `?data=…` örnek taslaklar (src/dev/worstCase); üretimde ölü kod.
  const worst = import.meta.env.DEV ? worstV2Drafts() : null
  const current = worst ? { status: "ready", data: worst, error: null } : state
  return { ...current, busy, gone, leaving, sent, changes, run, reload }
}
