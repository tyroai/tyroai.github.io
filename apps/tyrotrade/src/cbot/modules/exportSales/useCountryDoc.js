import { useEffect, useMemo, useState } from "react"
import { readGzJson } from "@/cbot/data/gzJson"
import { useCbotData } from "@/cbot/data/useCbotData"
import { mergeCountryDocs } from "./countryLogic"
import { SEASONS_BACK } from "./seasons"

const pending = new Map()

export function loadCountryArchive(product) {
  if (!pending.has(product)) {
    const request = fetch(`${import.meta.env.BASE_URL}cbot-archive/export-countries-${product}.json.gz`)
      .then((res) => {
        if (!res.ok) throw new Error(`ülke arşivi: ${res.status}`)
        return readGzJson(res)
      })
      .catch((err) => {
        pending.delete(product)
        throw err
      })
    pending.set(product, request)
  }
  return pending.get(product)
}

export function useCountryDoc(product, my) {
  const live = useCbotData(`export-sales-countries-${product}`)
  const [archive, setArchive] = useState({ product: null, doc: null, failed: false })
  const doc = live.status === "ready" && live.data?.product === product ? live.data : null
  const first = doc ? Math.min(...Object.keys(doc.seasons).map(Number)) : null
  const needed = first !== null && my - SEASONS_BACK < first
  const mine = archive.product === product ? archive : null
  useEffect(() => {
    if (!needed) return undefined
    let alive = true
    loadCountryArchive(product)
      .then((file) => alive && setArchive({ product, doc: file, failed: false }))
      .catch(() => alive && setArchive({ product, doc: null, failed: true }))
    return () => {
      alive = false
    }
  }, [needed, product])
  const merged = useMemo(() => mergeCountryDocs(doc, mine?.doc), [doc, mine?.doc])
  const state = !needed ? "idle" : mine?.failed ? "error" : mine?.doc ? "ready" : "loading"
  return { status: live.status === "ready" && !doc ? "loading" : live.status, doc: merged, archive: state }
}
