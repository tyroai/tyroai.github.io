import { useLayoutEffect, useMemo, useRef, useState } from "react"

/**
 * İmzayı kabının genişliğine sığdırır: kaba `box` ve `boxStyle`, içteki metne `ink` ve `inkStyle`.
 * zoom değil scale: Safari zoom ile küçülen yazıyı 9 pikselin altına indirmez, satırlar üst üste biner.
 * Kap zaten yakınlaşmışsa (İmza'nın camı) --out onu içeride geri alır, --in ölçeğe katar: metin hep gerçek boyunda dizilir.
 */
export function useFit(html, ink, max = 1) {
  const box = useRef(null), own = useMemo(() => +(html.match(/width="(\d+)"/)?.[1] ?? 600), [html]), [{ k, h }, set] = useState({ k: 1, h: 0 })
  useLayoutEffect(() => {
    const read = () => { const w = box.current.clientWidth, h = ink.current.clientHeight, k = w ? Math.min(max, w / own) : 1; set((p) => (p.k === k && p.h === h ? p : { k, h })) }, ro = new ResizeObserver(read)
    read(); ro.observe(box.current); ro.observe(ink.current)
    return () => ro.disconnect()
  }, [html, own, max, ink])
  return { box, k, own, boxStyle: h ? { height: h * k } : undefined, inkStyle: { transform: `scale(calc(${k} * var(--in, 1)))` } }
}
