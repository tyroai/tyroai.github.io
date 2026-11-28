// tyroProject belge deposu: Dataverse `tyro_rmdoc` tablosu. Plan tek satırda JSON durur (tür "plan");
// plan geçmişi aynı tabloda "snapshot" satırları. Yazma sürüm etiketiyle (ETag, If-Match):
// başkası arada kaydettiyse 412 döner ve hiçbir şey ezilmez.
import { tyroCall } from "@/lib/tyroService"
import { gorevliOboToken } from "@/lib/gorevliId"

const FORMATTED = "OData.Community.Display.V1.FormattedValue"
export const RM_CONFLICT = "conflict"
export const RM_NOT_MODIFIED = "not-modified"

/**
 * Görevliye (`api/tyro` › rm-*) tek istek: tarayıcı tyroProject tablosuna kendi Dataverse belirteciyle
 * gitmez (ADR 0016). Erişim kuralı görevlide de aynı: görme düzenleyici ∨ yönetici ∨ tyroProject yetkisi,
 * yazma yalnız düzenleyici. Hata eski sözleşmeyle: 412 çakışma, 401 oturum, 403 yetki.
 */
async function call(op, body, query) {
  try {
    return await tyroCall(op, body, { query, obo: await gorevliOboToken() })
  } catch (err) {
    if (err?.status === 412) err.code = RM_CONFLICT
    throw err
  }
}

function metaOf(row) {
  return {
    id: row.tyro_rmdocid,
    etag: row["@odata.etag"] ?? null,
    name: row.tyro_name ?? "",
    kind: row.tyro_kind ?? "",
    note: row.tyro_note ?? "",
    modifiedOn: row.modifiedon ?? null,
    modifiedBy: row[`_modifiedby_value@${FORMATTED}`] ?? "",
  }
}

function parseContent(row) {
  try {
    return row.tyro_content ? JSON.parse(row.tyro_content) : null
  } catch {
    return null
  }
}

/** Planın satırı: { meta, doc } — tabloda plan yoksa null. */
export async function readPlan() {
  const data = await call("rm-plan")
  const row = data?.value?.[0]
  return row ? { meta: metaOf(row), doc: parseContent(row) } : null
}

/** Plan değişti mi? Değişmediyse 304 ile ucuz cevap: { fresh: true }. */
export async function checkPlan(id, etag) {
  const out = await call("rm-check", undefined, { id, ...(etag && { etag }) })
  return out.fresh ? { fresh: true } : { fresh: false, meta: metaOf(out.row) }
}

/** Planı yazar; `etag` eskiyse RM_CONFLICT fırlatır. Yeni meta döner. */
export async function writePlan(id, etag, doc) {
  return metaOf(await call("rm-write", { id, etag: etag || "*", doc }))
}

/** İlk yükleme: tabloda plan satırı yoksa oluşturur. */
export async function createPlan(doc) {
  return metaOf(await call("rm-create", { doc }))
}

/** Anlık görüntü: planın o anki hâli, geri dönülebilsin diye. */
export async function createSnapshot(doc, note) {
  return metaOf(await call("rm-snapshot", { doc, note: String(note || "").slice(0, 2000) }))
}

/** Son anlık görüntüler (içeriksiz). */
export async function listSnapshots(top = 20) {
  const data = await call("rm-snapshots", undefined, { top: String(top) })
  return (data?.value ?? []).map(metaOf)
}

/** Tek satırın içeriği (anlık görüntüye dönmek için). */
export async function readDoc(id) {
  const data = await call("rm-doc", undefined, { id })
  return { meta: metaOf(data), doc: parseContent(data) }
}
