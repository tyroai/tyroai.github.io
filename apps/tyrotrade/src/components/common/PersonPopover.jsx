/**
 * Kişi kartı yeri (tyroAI'da ad/foto basınca açılan kişi kartı): tyroTrade'de henüz yok. Posta
 * okuyucusunun çağırdığı arayüz (`children(triggerProps)`) korunur; kart gelene dek tetik boş
 * özellik verir ve basış bir şey açmaz. Kart eklenince yalnız bu dosya değişir.
 */
export function PersonPopover({ children }) {
  return children({})
}
