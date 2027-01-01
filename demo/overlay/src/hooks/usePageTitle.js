import { useEffect } from "react"

/** Toplantı uyarısının ("⏱ 5 dk · ") ve sohbet rozetinin ("(2) Yeni yanıt · ") öneki sayfa değişince de kalır. */
const PREFIX = /^(?:⏱|\(\d+\)) .*? · /

/** Sekmede hangi sayfada olduğun: "Keşfet · tyro ai". Ailenin öteki uygulamalarıyla aynı düzen. */
export function usePageTitle(page) {
  useEffect(() => {
    if (!page) return
    document.title = `${document.title.match(PREFIX)?.[0] ?? ""}${page} · tyro ai`
  }, [page])
}
