import { useEffect, useState } from "react"
import { lookupUpn } from "@/access/accessStore"
import { msalInstance } from "@/lib/msal"
import { dvApi } from "@/lib/dataverse"
import { sameAgentName } from "@/lib/agentName"

/**
 * Sohbette hangi asistanların görüneceği tyroAI'nin yetki tablosundan (`tyro_authorizedapp`,
 * `tyro_apps`, tyro ortamı): tyroTrader / tyroOffice orada yazılıysa görünür. Ajan erişimi tyro'nun Güvenlik
 * sayfasından yönetilir; tyroTrade'in Güvenlik sayfası kişi eklerken tyroTrader'ı kendisi verir.
 *
 * Bu bir GÖRÜNÜM kapısı: verinin asıl kapısı MCP'de (sohbet yetkisi tyro_TradeUserSecurity'den).
 * Bu yüzden sorulamazsa (`null`) liste süzülmez — ağ hatası kimseyi asistansız bırakmasın.
 */
export function useTyroAgentAccess(enabled) {
  const [apps, setApps] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    const upn = lookupUpn(msalInstance.getActiveAccount()?.username)
    if (!upn) return undefined
    let alive = true
    dvApi(
      `/tyro_authorizedapps?$select=tyro_apps&$filter=tyro_useremail eq '${upn.replace(/'/g, "''")}'&$top=1`,
    )
      .then((data) => {
        if (!alive) return
        const row = data?.value?.[0]
        setApps(
          String(row?.tyro_apps ?? "")
            .split(";")
            .map((s) => s.trim())
            .filter(Boolean),
        )
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [enabled])
  return apps
}

/** Asistanları kişinin tyro yetkisine göre süzer; yetki bilinmiyorsa (`null`) dokunmaz. */
export function filterAgentsByTyro(agents, apps) {
  if (!apps) return agents
  return agents.filter((a) => apps.some((name) => sameAgentName(name, a.name)))
}
