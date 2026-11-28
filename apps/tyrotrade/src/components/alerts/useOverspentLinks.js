import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { fixedCostsOverspentPath, overspentLinks } from "@/lib/fixedCostsLink"

const ROUTE = { trade: "fixed-costs", energy: "nonagro-fixed-costs" }

/**
 * Uyarıların Sabit Giderler bağlantıları (`overspentLinks`), yalnız kişinin açabildiği bölümler. Uyarı
 * yokken (boş durumlar) kişinin açabildiği ilk bölüme tek bağlantı, Trade önce.
 */
export function useOverspentLinks(items, period) {
  const access = useAccess()
  const canOpen = (section) => canOpenRoute(access, ROUTE[section])
  if (items.length) return overspentLinks(items, period, canOpen)
  const section = ["trade", "energy"].find(canOpen)
  return section ? [{ section, path: fixedCostsOverspentPath(period, section), labelKey: "alerts.open" }] : []
}
