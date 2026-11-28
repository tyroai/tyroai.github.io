import { useEffect, useState } from "react"

/** Şimdiki zaman, her `every` ms'de tazelenir (Dashboard girişindeki tarih ve saat). */
export function useNow(every = 30_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), every)
    return () => clearInterval(id)
  }, [every])
  return now
}
