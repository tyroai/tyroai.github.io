import { lazy, Suspense } from "react"

// Demo: Trade'in anasayfası ortak tyro kitiyle yazıldı (`demo/apps/tyrotrade/home`), kaynağın başlatıcısı kullanılmaz.
const Home = lazy(() => import("@tyro/trade-home/Home.jsx"))

export function AppLauncher(props) {
  return (
    <Suspense fallback={null}>
      <Home {...props} />
    </Suspense>
  )
}
