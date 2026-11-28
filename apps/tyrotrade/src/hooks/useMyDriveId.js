import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { FILES_SCOPES } from "@/hooks/useDriveItems"

/**
 * Kullanıcının KENDİ OneDrive sürücüsünün kimliği.
 *
 * Sohbetteki referans seçicisi dosyaları OneDrive / SharePoint diye ayırıyor
 * ve bunun tek KESİN sinyali bu: satırın `parentReference.driveId` değeri bu
 * kimlikle eşleşiyorsa dosya kullanıcınındır, eşleşmiyorsa başka bir
 * sürücüde — yani bir SharePoint kitaplığında — yaşıyor.
 *
 * Neden alan yetmedi: `/me/drive/recent` satırlarında `parentReference`
 * çoğu zaman `driveType` taşımıyor ve adres deseni (`-my.` / `/sites/`)
 * bulutlara ve özel alan adlarına göre değişiyor. İkisi de yedek olarak
 * duruyor (bkz. OfficeTabs), ama karar önce buradan veriliyor.
 *
 * Tek GET, oturum ömrü boyunca modül önbelleğinde; kapsam zaten dosya
 * listesinin kapsamı, yani yeni bir izin istenmiyor.
 */
let cache = null
let inflight = null

export function clearMyDriveIdCache() {
  cache = null
  inflight = null
}

export function useMyDriveId() {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [id, setId] = useState(() => cache)

  useEffect(() => {
    if (cache || !isMsalConfigured || !account) return
    let alive = true
    inflight ??= graphGet(instance, account, { path: "/me/drive?$select=id", scopes: FILES_SCOPES })
      .then((res) => {
        if (res.status !== STATUS.ready) {
          // Başarısızlık saklanmaz: izin sonradan verilirse bir sonraki
          // açılışta yeniden sorulsun.
          inflight = null
          return null
        }
        cache = res.data?.id ?? null
        return cache
      })
    inflight.then((v) => {
      if (alive) setId(v)
    })
    return () => {
      alive = false
    }
  }, [account, instance])

  return id
}
