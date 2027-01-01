import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { worstV2Units } from "@/dev/worstCase/selfServiceV2"
import { readV2Categories, readV2Units, setV2Via } from "@/features/selfservice/v2/lib/v2Api"
import { categoryOptions, categoryResolver } from "@/features/selfservice/v2/lib/v2Categories"
import { createViaServiceV2 } from "@/features/selfservice/v2/lib/v2Writer"
import { SelfServiceV2 } from "./useSelfServiceV2"
import { useV2Drafts } from "./useV2Drafts"


const cache = new Map()
const load = (company, via) => {
  const key = `${via}:${company}`
  if (!cache.has(key))
    cache.set(
      key,
      readV2Categories(company).catch((e) => {
        cache.delete(key)
        throw e
      }),
    )
  return cache.get(key)
}

let unitsOnce = null
const loadUnits = () => {
  const worst = import.meta.env.DEV ? worstV2Units() : null
  if (worst) return Promise.resolve(worst)
  unitsOnce ??= readV2Units().catch((e) => {
    unitsOnce = null
    throw e
  })
  return unitsOnce
}

export function SelfServiceV2Provider({ children, via = "" }) {
  setV2Via(via)
  const [company, setCompany] = useState("")
  const [got, setGot] = useState({ company: "", rows: [], error: null })
  const [units, setUnits] = useState(null)
  const wantUnits = useCallback(() => {
    loadUnits()
      .then(setUnits)
      .catch(() => setUnits({ departments: [], centers: [], own: { center: "" }, failed: true }))
  }, [])
  const drafts = useV2Drafts(via)
  const draftData = drafts.data
  const removed = drafts.gone
  const { leaving, sent } = drafts
  const changes = drafts.changes
  const target = useRef(null)
  const [editing, setEditing] = useState(null)
  const [editKind, setEditKind] = useState(null)
  const setEditTarget = useCallback((t) => {
    target.current = t ?? null
    setEditing(t?.kind === "expense" ? t.number : null)
    setEditKind(t?.kind ?? null)
  }, [])
  const submit = useRef(false)
  const setSubmitAfter = useCallback((on) => {
    submit.current = Boolean(on)
  }, [])

  useEffect(() => {
    if (!company) return undefined
    let live = true
    load(company, via)
      .then((rows) => live && setGot({ company, rows, error: null }))
      .catch((error) => live && setGot({ company, rows: [], error }))
    return () => {
      live = false
    }
  }, [company, via])

  const value = useMemo(() => {
    const options = got.company === company ? categoryOptions(got.rows) : []
    return {
      company,
      setCompany,
      options,
      loading: Boolean(company) && got.company !== company,
      error: got.company === company ? got.error : null,
      categoryOf: categoryResolver(options),
      create: (kind, record) => createViaServiceV2(kind, record, target.current, submit.current),
      setEditTarget,
      editing,
      editKind,
      setSubmitAfter,
      units,
      wantUnits,
      drafts,
      draftData,
      removed,
      leaving,
      sent,
      changes,
    }
  }, [
    company,
    got,
    drafts,
    draftData,
    removed,
    leaving,
    sent,
    changes,
    editing,
    editKind,
    setEditTarget,
    setSubmitAfter,
    units,
    wantUnits,
  ])

  return <SelfServiceV2 value={value}>{children}</SelfServiceV2>
}
