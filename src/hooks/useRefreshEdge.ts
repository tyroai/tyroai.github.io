import { useCallback, useRef } from "react"

/**
 * Yenile sayacının (`nonce`) bu kanca örneğinde DEĞİŞTİĞİ anı yakalar. Efektin içinde çağrılır:
 * `true` dönerse çağıran o anahtarın önbelleğini siler ve okur, `false`sa önbellek tazeyse onu
 * kullanır. Eski kural (`hit.nonce === nonce`) sayaç örneğe ait olduğu için bozuktu: bir kez
 * yenilenen önbelleği sıfırdan açılan her örnek (sayaç 0) ıskalıyor, süre dolana dek her açılış
 * yeniden istek atıyordu. Silme kalıcı olduğundan efekt başka nedenle yeniden koşsa da yenileme
 * kaybolmaz.
 */
export function useRefreshEdge(nonce: number): () => boolean {
  const last = useRef(nonce)
  return useCallback(() => {
    const forced = last.current !== nonce
    last.current = nonce
    return forced
  }, [nonce])
}
