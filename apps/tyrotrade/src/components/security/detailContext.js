import { createContext } from "react"

/**
 * Ayrıntının çerçevesinden (`DetailFrame`) başlığa (`Shell`) inen iki şey: kapat düğmesi ve
 * satırın kimlik işareti (kişide renkli baş harf, öteki merceklerde ikon). Bağlam ile, çünkü
 * `Shell`i dört mercekte ayrı ayrı `SecurityDetail` çiziyor.
 */
export const DetailFrameContext = createContext({ onClose: null, avatar: null, inSheet: false })

/**
 * Düzenleme: yetki tablosunun satırları (UPN → satır), oturumun adresi ve iki yazma eylemi.
 * `SecurityPage` sağlar, kişi ayrıntısındaki `PersonEditor` okur (ayrıntı portalda çizildiği
 * için prop zinciri yerine bağlam).
 */
export const SecurityEditContext = createContext({
  rowsByUpn: new Map(),
  myUpn: "",
  save: async (row) => row,
  remove: async () => {},
})
