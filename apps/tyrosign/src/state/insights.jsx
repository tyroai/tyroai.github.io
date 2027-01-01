// TYRO'nun ışığı: kayıttan hesaplanan içgörüler. Metin en çok 12 sözcük; her düğme geri alınabilir.
import { useMemo } from "react"
import { ME } from "@tyro/world"
import { darkLost, expiredBanners, expiredCampaigns, fillPhones, identity, makeHolidayCampaign, missingPhones, nextHoliday, releaseBanners, saveDark, seal, sealPeople, staleTitles, unsealed, useSign } from "./index.js"

/** Masa açıksa ışık söner ve mühür törenle basılır (bildirimi ve geri alması orada); değilse doğrudan */
const stamp = () => {
  const b = document.querySelector('.sgm [data-light="muhurle"] button, .sgm + .ty-dock [data-light="muhurle"] button')
  if (!b) return seal()?.undo
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
  return void setTimeout(() => b.click(), 340)
}

/** Shell `tyro` özelliği: [{ id, page, at, text, action }] */
export function useInsights() {
  const s = useSign()
  return useMemo(() => {
    const me = identity(ME.id), late = expiredBanners(), titles = staleTitles(), phones = missingPhones(), dark = darkLost(), fresh = unsealed().filter((id) => !identity(id).missing.length), fest = nextHoliday()
    const at = (ids) => ids.map((id) => `kisi-${id}`), mine = (ids) => (ids.includes(ME.id) ? { page: "imza", at: "saglik" } : { page: "ekip", at: at(ids.slice(0, 1)) })
    return [
      me.changed.length > 0 && !me.missing.length && { id: "muhursuz-fark", page: "masa", at: "muhur", text: `Mührün çatladı: ${me.changed.length} değişiklik henüz yayında değil.`, action: { label: "Mühürle", done: false, run: stamp } },
      late.length > 0 && { id: "biten-afis", ...mine(late), text: `${expiredCampaigns()[0].title} bitti, ${late.length} imzada hâlâ duruyor.`, action: { label: "Yenisine geç", done: "Afişler yenilendi", run: () => releaseBanners() } },
      titles.length > 0 && { id: "eski-unvan", page: "ekip", at: at(titles.slice(0, 1)), text: `${titles.length} kişinin unvanı değişti, yayındaki imzası eski.`, action: { label: "Mühürle", done: "Mühürlendi", run: () => sealPeople(titles, "Yeni unvan").undo } },
      phones.length > 0 && { id: "eksik-cep", page: "ekip", at: at(phones.slice(0, 1)), text: `${phones.length} kişinin cep numarası eksik, kadroda var.`, action: { label: "Tamamla", done: "Telefonlar tamamlandı", run: () => fillPhones(phones) } },
      dark.length > 0 && { id: "koyu-isaret", ...mine(dark), text: `Koyu postada ${dark.length} imzanın işareti sönüp kayboluyor.`, action: { label: "Zemine al", done: "Koyu tema onarıldı", run: () => saveDark(dark) } },
      fest && !fest.campaign && fest.days <= 90 && { id: "bayram-afisi", page: "kampanya", at: "bayram", text: `${fest.name} ${fest.days} gün sonra, afişi henüz yok.`, action: { label: "Hazırla", done: "Afiş hazır", run: () => makeHolidayCampaign()?.undo } },
      fresh.length > 0 && { id: "muhursuz-kisi", page: "ekip", at: at(fresh.slice(0, 1)), text: `${fresh.length} kişinin bilgisi tamam, imzası hiç yayına çıkmadı.`, action: { label: "Mühürle", done: "İlk sürümler yayında", run: () => sealPeople(fresh, "İlk sürüm").undo } },
    ].filter(Boolean)
  }, [s])
}
