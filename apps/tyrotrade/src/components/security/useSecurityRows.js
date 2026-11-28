import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { replaceOwnRow, getAccessState } from "@/access/accessStore"
import { invalidateCostCenterOwners } from "@/access/costCenterOwnersStore"
import {
  createSecurityRow,
  deleteSecurityRow,
  fetchSecurityRows,
  fetchUserNames,
  updateSecurityRow,
} from "@/access/securityClient"
import { emptySecurityRow, normalizeUpn } from "@/access/securityTable"
import { grantTyroTradeApps, revokeTyroTradeApps } from "@/access/tyroAppSync"
import { syncTradeRoles } from "@/access/tradeRoleSync"
import { useLocale } from "@/hooks/useLocale"

/**
 * Güvenlik sayfasının verisi: yetki tablosunun bütün satırları + TYRO'daki kullanıcı adları.
 *
 * Yazmalar SUNUCUNUN yanıtıyla listeye işlenir (iyimser değil): satır Dataverse'in döndürdüğü
 * hâliyle çizilir, yani ekranda görünen her zaman kaydedilmiş olandır. Yönetici kendi satırını
 * değiştirirse oturum profili de hemen tazelenir (`replaceOwnRow`).
 *
 * `status`: loading · ready · error — "soramadık" ile "boş tablo" ayrı.
 *
 * Ekleme ve silme tyro'nun yetki tablosunu da günceller (`tyroAppSync.ts`). tyroTrade satırı
 * önce yazılır; tyro tarafı düşerse geri alınmaz, uyarı çıkar (yönetici elle tamamlar).
 */
export function useSecurityRows() {
  const { t } = useLocale()
  const [rows, setRows] = useState([])
  const [names, setNames] = useState(() => new Map())
  const [status, setStatus] = useState("loading")
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let alive = true
    fetchSecurityRows()
      .then(async (list) => {
        // Ad sorgusu düşerse liste yine çizilir (adresle); adlar bir süs, yetki değil.
        const found = await fetchUserNames(list.map((r) => r.upn)).catch(() => new Map())
        if (!alive) return
        setRows(list)
        setNames(found)
        setStatus("ready")
        setError(null)
      })
      .catch((err) => {
        if (!alive) return
        setStatus("error")
        setError(err)
      })
    return () => {
      alive = false
    }
  }, [reloadKey])

  const reload = useCallback(() => {
    setStatus("loading")
    setReloadKey((k) => k + 1)
  }, [])

  // Sorumlu alanı da bu satırlarda; bildirimlerdeki adlar bir sonraki çizimde tazelensin.
  const syncOwn = (row) => {
    if (normalizeUpn(row?.upn) === getAccessState().upn) replaceOwnRow(row)
    invalidateCostCenterOwners()
  }

  /** Yeni kişi: her şey kapalı başlar. Adı TYRO'dan çekilir (yoksa adresle görünür). */
  const tyroSync = useCallback(
    (work) =>
      work().catch((err) =>
        toast.warning(t("security.tyroSync.failed"), {
          description: String(err?.message ?? err).slice(0, 240),
        }),
      ),
    [t],
  )

  // Dataverse rolü (tyro Trade User / Admin) tabloyla aynı kalsın; düşerse satır yazılmış kalır, uyarı çıkar.
  const roleSync = useCallback(
    (row, member) =>
      syncTradeRoles(row.upn, { member, admin: member && !!row.isFullAdmin })
        .then((changes) => {
          for (const c of changes) {
            toast.success(t(c.on ? "security.roleSync.granted" : "security.roleSync.revoked", { role: c.role }), {
              description: row.upn,
            })
          }
        })
        .catch((err) =>
        toast.warning(t("security.roleSync.failed"), {
          description: String(err?.message ?? err).slice(0, 240),
        }),
      ),
    [t],
  )

  const add = useCallback(async (upn) => {
    const created = await createSecurityRow(emptySecurityRow(upn))
    await roleSync(created, true)
    await tyroSync(() => grantTyroTradeApps(created.upn))
    const found = await fetchUserNames([created.upn]).catch(() => new Map())
    setRows((list) => [...list, created].sort((a, b) => a.upn.localeCompare(b.upn)))
    setNames((prev) => new Map([...prev, ...found]))
    syncOwn(created)
    return created
  }, [tyroSync, roleSync])

  const save = useCallback(async (row) => {
    const saved = await updateSecurityRow(row)
    await roleSync(saved, true)
    setRows((list) => list.map((r) => (r.id === saved.id ? saved : r)))
    syncOwn(saved)
    return saved
  }, [roleSync])

  const remove = useCallback(async (row) => {
    await deleteSecurityRow(row.id)
    await roleSync(row, false)
    await tyroSync(() => revokeTyroTradeApps(row.upn))
    setRows((list) => list.filter((r) => r.id !== row.id))
    if (normalizeUpn(row.upn) === getAccessState().upn) replaceOwnRow(null)
    invalidateCostCenterOwners()
  }, [tyroSync, roleSync])

  return { rows, names, status, error, reload, add, save, remove }
}
