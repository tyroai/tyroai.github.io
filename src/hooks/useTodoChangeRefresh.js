import { useEffect, useId } from "react"
import { onTodoChanged } from "@/lib/todoSync"

/**
 * Başka bir yüzey To Do'ya yazdıysa (Denetim Merkezi'nin Hızlı görevi, To-Do sayfası, Bugünün
 * görevleri, Ufukta, posta) ekranda açık duran kanca hemen yeniden okusun (`reload`). Kendi yazdığı
 * (`self`) yok sayılır; art arda yazmalar `delay` içinde tek okumada toplanır. Önbelleği bayatlatmak
 * yalnız bir sonraki açılışı düzeltiyordu: açık karta yeni görev sayfa yenilenene dek düşmüyordu.
 */
export function useTodoChangeRefresh(self, reload, delay) {
  useEffect(() => {
    let timer = null
    const off = onTodoChanged((source) => {
      if (source === self) return
      clearTimeout(timer)
      timer = setTimeout(reload, delay)
    })
    return () => {
      clearTimeout(timer)
      off()
    }
  }, [self, reload, delay])
}

/**
 * Aynı kancanın birden çok örneği varsa (To Do panosu: sayfa, Kadran, sesli not) her biri ayrı
 * kaynak olur: biri yazınca öteki ekrandakiler de yeniden okur. Dönen: bu örneğin kaynak adı.
 */
export function useOwnTodoSource(prefix, reload, delay) {
  const self = `${prefix}:${useId()}`
  useTodoChangeRefresh(self, reload, delay)
  return self
}
