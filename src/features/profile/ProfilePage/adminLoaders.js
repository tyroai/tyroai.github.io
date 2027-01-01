export const LOADERS = {
  catalog: () => import("@/features/settings/SettingsPage"),
  orb: () => import("../orbStudio/MascotStudioCard"),
}

export function prefetchSection(id) {
  LOADERS[id]?.().catch(() => {
  })
}
