import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { worstV2Units } from "@/dev/worstCase/selfServiceV2"
import { readV2Categories, readV2Units, setV2Via } from "@/features/selfservice/v2/lib/v2Api"
import { categoryOptions, categoryResolver } from "@/features/selfservice/v2/lib/v2Categories"
import { createViaServiceV2 } from "@/features/selfservice/v2/lib/v2Writer"
import { SelfServiceV2 } from "./useSelfServiceV2"
import { useV2Drafts } from "./useV2Drafts"

/**
 * Self Servis v2 bağlamı: içindeki talep formları yeni ERP entity'lerine TASLAK yazar
 * (`v2Writer.ts`) ve masraf kategorilerini ERP'den, yansıtma şirketine göre alır. Taslaklar
 * (`drafts`) sayfanın kendi listesine katılır (`draftData` → `lib/v2Merge.ts`). Bağlamın dışında
 * (bugünkü Self Servis) hiçbir şey değişmez: `useSelfServiceV2()` → `null`.
 */

// Kategoriler kişiye özel değil (şirketin listesi): sayfa ömrü boyunca şirket başına bir kez.
const cache = new Map()
// Anahtar yolu da taşır: iki sayfa aynı listeyi kendi yolundan okur (kıyas).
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

// Merkez ve departman listesi şirketin, kişiye özel değil: ilk Ayrıntı açılınca bir kez.
let unitsOnce = null
const loadUnits = () => {
  // DEV: `?data=…` örnek liste; üretimde ölü kod.
  const worst = import.meta.env.DEV ? worstV2Units() : null
  if (worst) return Promise.resolve(worst)
  unitsOnce ??= readV2Units().catch((e) => {
    unitsOnce = null
    throw e
  })
  return unitsOnce
}

/**
 * `via`: "" → v2 sayfası, F&O'ya doğrudan; "dv" → Self Servis sayfası, aynı akış Dataverse sanal
 * tablolarından (`api/lib/fnoViaDataverse.js`).
 */
export function SelfServiceV2Provider({ children, via = "" }) {
  // Çizimde ayarlanır: çocukların efektleri (taslak okuması) bu bileşenin efektinden önce koşar.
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
  // Düzenle ile açılan formun hedefi (`v2Writer.ts` › EditTarget); form kapanınca boşalır.
  const target = useRef(null)
  // Düzenlenen masrafın numarası: formun "daha önce girilmiş" uyarısı kendi kalemlerini saymasın.
  const [editing, setEditing] = useState(null)
  // Düzenlenen taslağın türü: o formun kapanışı ERP'ye kaydeder, yerel taslak tutmaz (`useEditClose`).
  const [editKind, setEditKind] = useState(null)
  const setEditTarget = useCallback((t) => {
    target.current = t ?? null
    setEditing(t?.kind === "expense" ? t.number : null)
    setEditKind(t?.kind ?? null)
  }, [])
  // Masraf formunda hangi düğmeye basıldı: Onaya gönder (true) ya da Kaydet (false).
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
