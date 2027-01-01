// TYRO'nun gördükleri: her biri kayıttan hesaplanır, boşsa listeye girmez. { id, people: [kimlik], n }
import { campaigns, expired, identity, team } from "./select.js"

const ids = (f) => team().filter(f).map((p) => p.id)
/** Unvanı değişmiş ama mührü eski kişiler */
export const staleTitles = () => ids((p) => p.changed.includes("role") && !p.missing.length)
/** Biten afişi hâlâ taşıyanlar */
export const expiredBanners = () => ids((p) => expired(p.banner))
/** Koyu postada işareti kaybolanlar */
export const darkLost = () => ids((p) => !p.darkSafe)
/** Cebi eksik olanlar */
export const missingPhones = () => ids((p) => p.missing.includes("phone"))
/** Yalnız marka mührünün gerisinde kalanlar */
export const behindBrand = () => ids((p) => p.behind > 0 && !p.missing.length)
/** Hiç mührü olmayanlar */
export const unsealed = () => ids((p) => !p.seal)
/** Afişlerin adı (biten, hâlâ taşınan) */
export const expiredCampaigns = () => [...new Set(expiredBanners().map((id) => identity(id).banner.id))].map((id) => campaigns().find((c) => c.id === id))
