// TYRO'nun ışığı: kayıttan hesaplanan içgörüler. Metin en çok 12 sözcük; her düğme geri alınabilir.
import { useMemo } from "react"
import { ME } from "@tyro/world"
import { go } from "@tyro/ui"
import { darkLost, expiredBanners, expiredCampaigns, fillPhones, identity, makeHolidayCampaign, missingPhones, nextHoliday, releaseBanners, saveDark, seal, sealPeople, staleTitles, unsealed, useSign } from "./index.js"

/** Masa açıksa ışık söner ve mühür törenle basılır (bildirimi ve geri alması orada); değilse doğrudan */
const stamp = () => {
  const b = document.querySelector('.sgm [data-light="muhurle"] button, .sgm + .ty-dock [data-light="muhurle"] button')
  if (!b) return seal()?.undo
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
  return void setTimeout(() => b.click(), 340)
}

/** Ekip listesini yalnız o nedenle gösterir, ışık ilk satırların üstünde durur */
const list = (neden) => () => go("ekip", { gorunum: "kisiler", neden })
const own = { text: "İmzandaki afişin süresi bitti, yenisi hazır.", done: "Afişin yenilendi", run: () => releaseBanners([ME.id]) }
/** Shell `tyro` özelliği: [{ id, page, at, before, text, action, on }] · on: aynı içgörünün başka sayfadaki yeri */
export function useInsights() {
  const s = useSign()
  return useMemo(() => {
    const me = identity(ME.id), late = expiredBanners(), titles = staleTitles(), phones = missingPhones(), dark = darkLost(), fresh = unsealed().filter((id) => !identity(id).missing.length), fest = nextHoliday()
    const at = (ids) => ids.slice(0, 5).map((id) => `kisi-${id}`), crew = (ids, neden) => ({ page: "ekip", at: at(ids), before: list(neden) })
    // Kendi imzamda da varsa önce orada gösterilir; on: aynı içgörünün öteki sayfadaki sözü, yeri ve işi
    const mine = (ids, neden, on) => (ids.includes(ME.id) ? { page: "imza", at: "saglik", mine: true, on: { ekip: crew(ids, neden), ...on } } : { ...crew(ids, neden), mine: false, on })
    return [
      me.changed.length > 0 && !me.missing.length && { id: "muhursuz-fark", page: "masa", at: "muhur", text: `Mührün çatladı: ${me.changed.length} değişiklik henüz yayında değil.`, action: { label: "Mühürle", done: false, run: stamp } },
      late.length > 0 && { id: "biten-afis", ...mine(late, "afis", { masa: { at: "imza", ...own }, kampanya: { at: `kopmayan-${expiredCampaigns()[0].id}`, before: () => go("kampanya", { gorunum: "takvim" }) } }), text: `${expiredCampaigns()[0].title} bitti, ${late.length} imzada hâlâ duruyor.`, action: { label: "Yenisine geç", done: "Afişler yenilendi", run: () => releaseBanners() } },
      titles.length > 0 && { id: "eski-unvan", ...crew(titles, "unvan"), text: `${titles.length} kişinin unvanı değişti, yayındaki imzası eski.`, action: { label: "Güncelle", done: "İmzalar güncellendi", run: () => sealPeople(titles, "Yeni unvan").undo } },
      phones.length > 0 && { id: "eksik-cep", ...crew(phones, "telefon"), text: `${phones.length} kişinin cep numarası eksik, kadroda var.`, action: { label: "Tamamla", done: "Telefonlar tamamlandı", run: () => fillPhones(phones) } },
      dark.length > 0 && { id: "koyu-isaret", ...mine(dark, "koyu"), text: `Koyu postada ${dark.length} imzanın işareti sönüp kayboluyor.`, action: { label: "Zemine al", done: "Koyu tema onarıldı", run: () => saveDark(dark) } },
      fest && !fest.campaign && fest.days <= 90 && { id: "bayram-afisi", page: "kampanya", at: "bayram", before: () => go("kampanya", { gorunum: "takvim" }), text: `${fest.name} ${fest.days} gün sonra, afişi henüz yok.`, action: { label: "Hazırla", done: "Afiş hazır", run: () => makeHolidayCampaign()?.undo } },
      fresh.length > 0 && { id: "muhursuz-kisi", ...crew(fresh, "muhursuz"), text: `${fresh.length} kişinin bilgisi tamam, imzası hiç yayına çıkmadı.`, action: { label: "Yayınla", done: "İlk imzalar yayında", run: () => sealPeople(fresh, "İlk sürüm").undo } },
    ].filter(Boolean)
  }, [s])
}
