import { useConfig } from "@/hooks/useConfig"
import { useAppLock } from "@/hooks/useAuthorizations"
import { HeroSection } from "./LauncherHero"
import { LauncherCatalog } from "./LauncherCatalog"

export function AppLauncher({ onOpenChat, onNewChat }) {
  const { agents } = useConfig()
  const lock = useAppLock()
  const briefAgent = lock.ready
    ? (agents.find((a) => !lock.isLocked(a.name)) ?? null)
    : (agents[0] ?? null)

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 overflow-y-auto px-3 pb-10 sm:gap-5 sm:px-4 sm:pb-12 lg:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <HeroSection onNewChat={onNewChat} briefAgent={briefAgent} />

      { }
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent"
      />

      <LauncherCatalog onOpenChat={onOpenChat} />
    </div>
  )
}
