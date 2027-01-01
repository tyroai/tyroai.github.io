import { useEffect } from "react"
import "@tyro/ui/index.css"
import { LightProvider, Num, Orb, setLocale, Tips, Toasts } from "@tyro/ui"
import { useTheme } from "@/hooks/useTheme"
import "./home.css"

setLocale("en")

export default function Home() {
  const { theme } = useTheme()
  useEffect(() => { document.documentElement.dataset.tyTheme = theme }, [theme])
  return (
    <div className="ty th-home" data-ty-app="trade">
      <LightProvider>
        <Orb size={56} />
        <Num v={1240000} kind="money" cur="USD" className="ty-big" />
        <Toasts />
        <Tips />
      </LightProvider>
    </div>
  )
}
