import { useCallback, useLayoutEffect, useRef } from "react"

/**
 * Kabına sığmayan içerik için sıkılaşma kademesi: öğeye `data-fit="0..max"` yazar, CSS her
 * kademede biraz daha sıkı düzen çizer (bilgi gizlenmez, boşluk ve dizilim değişir). Kartın boyu
 * ekran yüksekliğine ve yazı tipine bağlı: başka bilgisayarda aynı içerik sığmayabiliyor.
 *
 * Her ölçüm tam hâlden (0) başlar ve sığana kadar kademe artırır: sonuç salınmaz. Gözlenen öğe
 * kabın kendisi (boyu içerikten bağımsız), içerik değil — gözlem döngüsü olmaz. Öğenin yüksekliği
 * kaptan gelmeli (`min-h-0`); içerik boyunda büyüyen öğe hiç taşmaz, kademe 0 kalır. İçinde kendi
 * taşmasını kesen (`overflow-hidden`) alt kutu `data-fit-box` taşır: onun taşması da sayılır.
 * Geri dönen değer geri çağrımlı ref: öğe sonradan çizilse de (yükleme, katlı kart) gözlem başlar.
 */
export function useFitLevel<T extends HTMLElement>(max: number) {
  const node = useRef<T | null>(null)
  const fit = useCallback(() => {
    const el = node.current
    if (!el) return
    const boxes = [...el.querySelectorAll<HTMLElement>("[data-fit-box]")]
    // Öğenin kendi taşması çocukların alt kenarıyla ölçülür: scrollHeight süs gölgelerini,
    // ipucu oklarını da sayar ve her kartı en sıkı kademeye iterdi.
    const kids = [...el.children] as HTMLElement[]
    const over = () =>
      kids.some((c) => c.offsetTop + c.offsetHeight > el.offsetTop + el.clientHeight + 1) ||
      boxes.some((b) => b.scrollHeight > b.clientHeight + 1)
    let level = 0
    el.dataset.fit = "0"
    while (level < max && over()) {
      level += 1
      el.dataset.fit = String(level)
    }
  }, [max])

  // Her çizimde: hafta değişince satırlar değişir, kabın boyu değişmez.
  useLayoutEffect(() => fit())

  return useCallback(
    (el: T | null) => {
      node.current = el
      if (!el) return
      fit()
      let live = true
      document.fonts?.ready.then(() => live && fit())
      const box = el.parentElement
      const ro = box && typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null
      if (box) ro?.observe(box)
      return () => {
        live = false
        ro?.disconnect()
        node.current = null
      }
    },
    [fit],
  )
}
