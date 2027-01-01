import { useCallback, useEffect, useRef, useState } from "react"
import { createSessionCache } from "@/lib/sessionCache"
import { msalInstance } from "@/lib/msal"
import { gorevliOboToken } from "@/lib/gorevliId"
import { tyroCall } from "@/lib/tyroService"
import { readDevAuthBypass } from "@/lib/devAuth"
import type { ReportDoc } from "./lib/doc"
import { buildDoc } from "./lib/rows"
import { readSaved, writeSaved, type Saved } from "./lib/store"
import { waiting, type Job } from "./lib/pace"
import { TOPIC_KEYS } from "./lib/doc"
import { monthsUntil, pullAll, pullChanges, type OnMonth, type Page } from "./lib/sync"

interface Ready {
  doc: ReportDoc
  saved: Saved | null
}
// Sayfadan çıkıp dönünce depo yeniden açılmasın; çıkışta silinir.
const cache = createSessionCache<string, Ready>({
  ttlMs: 24 * 3_600_000,
  maxEntries: 1,
  name: "tibotReport",
})
const KEY = "report"

const account = () => msalInstance.getActiveAccount()?.homeAccountId ?? ""
const read = async (query: Record<string, string>) =>
  (await tyroCall("tibot-rows", undefined, {
    query,
    // BT grubunun üyeliği kimlik belgesine sığmadıysa görevli onu kişi adına sorar.
    obo: await gorevliOboToken(),
  })) as unknown as Page

/** Bu tarayıcıda duran rapor; yoksa `null`. */
async function openSaved(): Promise<Ready | null> {
  // Geliştirmede oturumsuz gezme: uydurma belge. Üretimde bu dal pakete girmez.
  if (import.meta.env.DEV && readDevAuthBypass()) {
    const doc = (await import("./lib/sampleDoc")).sampleDoc()
    return doc && { doc, saved: null }
  }
  const saved = await readSaved(account())
  return saved && { doc: buildDoc(saved.rows, saved.asOf, saved.method), saved }
}

export type Problem = "failed" | "no-key" | null

/**
 * Yönetici raporu: veri Ticket'tan (görevli iletir), bu tarayıcıda saklanır. Kendiliğinden hiçbir
 * istek gitmez; `refresh` ilk kez bütün talepleri, sonra yalnız değişenleri çeker.
 */
export function useTibotReport() {
  const [doc, setDoc] = useState<ReportDoc | null>(() => cache.get(KEY)?.doc ?? null)
  const [opened, setOpened] = useState(doc !== null)
  // İlk çekimin ayları; ekran çizimini bitirince (`settle`) boşalır.
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [problem, setProblem] = useState<Problem>(null)
  const busy = useRef(false)

  useEffect(() => {
    if (opened) return
    let live = true
    openSaved().then((ready) => {
      if (!live) return
      if (ready) {
        cache.set(KEY, ready)
        setDoc(ready.doc)
      }
      setOpened(true)
    })
    return () => {
      live = false
    }
  }, [opened])

  const onMonth = useCallback<OnMonth>((from, rows) => {
    setJobs(
      (all) =>
        all?.map((job) => {
          if (job.key !== from) return job
          if (!rows) return { ...job, state: "busy", at: performance.now() }
          const topics = TOPIC_KEYS.map((_, k) => rows.filter((r) => r[5] === k).length)
          return { ...job, state: "done", count: rows.length, topics }
        }) ?? null,
    )
  }, [])

  const refresh = useCallback(async () => {
    if (busy.current) return false
    busy.current = true
    setProblem(null)
    const who = account()
    const same = () => account() === who
    try {
      const old = cache.get(KEY)?.saved
      if (!old) setJobs(waiting(monthsUntil(new Date()).map(([from]) => from)))
      const saved = old ? await pullChanges(read, old) : await pullAll(read, onMonth)
      if (!same()) return false
      const ready = { doc: buildDoc(saved.rows, saved.asOf, saved.method), saved }
      cache.set(KEY, ready)
      setDoc(ready.doc)
      void writeSaved(who, saved, () => same() && cache.get(KEY) === ready)
      return true
    } catch (err) {
      const status = (err as { status?: number })?.status
      setProblem(status === 503 ? "no-key" : "failed")
      setJobs(null)
      return false
    } finally {
      busy.current = false
    }
  }, [onMonth])
  const settle = useCallback(() => setJobs(null), [])

  return { doc, opened, jobs, problem, refresh, settle }
}
