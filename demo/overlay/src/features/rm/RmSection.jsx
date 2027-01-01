import { useEffect } from "react"
import { openTyroApp } from "@/tyro-brand/tyroPassage"

/**
 * Demo: tyro Project kendi uygulaması (`/tyroproject/`). Eski `/rm` adresleri tyro geçişiyle oraya gider;
 * geri tuşu bu adrese takılmasın diye önce geçmişteki yer Anasayfa'ya çevrilir.
 */
export default function RmSection() {
  useEffect(() => {
    window.history.replaceState(null, "", "/myspace")
    openTyroApp("project")
  }, [])
  return null
}
