import { useCallback, useRef } from "react"

export function useRefreshEdge(nonce: number): () => boolean {
  const last = useRef(nonce)
  return useCallback(() => {
    const forced = last.current !== nonce
    last.current = nonce
    return forced
  }, [nonce])
}
