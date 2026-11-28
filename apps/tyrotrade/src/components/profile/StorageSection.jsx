import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { localStorageRegistry } from "@/data/appMeta"
import { useConfig } from "@/hooks/useConfig"
import { useLocale } from "@/hooks/useLocale"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { Group, Row } from "./rows"

function byteSize(str) {
  if (!str) return 0
  if (typeof Blob !== "undefined") return new Blob([str]).size
  return new TextEncoder().encode(str).length
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

/**
 * Bu tarayıcı — `appMeta.js` envanterindeki her anahtar, ne tuttuğu ve boyutu; tek tek ya da
 * hepsi birden silinir. Satır dili profilin geri kalanıyla aynı (grup + ayraçlı satır).
 */
export function StorageSection() {
  const { t, locale } = useLocale()
  const { theme } = useTheme()
  const { palette } = usePalette()
  const config = useConfig()
  const [bump, setBump] = useState(0)

  const summaries = useMemo(
    () => ({
      "tyrotrade-theme": theme,
      "tyrotrade-palette": palette,
      "tyrotrade-locale": locale,
      "tyrotrade-config-v1": `${config.allAgents.length} agent · ${config.aiApps.length} AI · ${config.allBusinessApps.length} iş`,
      "tyrotrade-hidden-v1": `${config.hidden.agents.length + config.hidden.businessApps.length} gizli`,
      "tyrotrade-order-v1": `${config.order.agents.length + config.order.businessApps.length} sıralı`,
    }),
    [theme, palette, locale, config],
  )

  const entries = useMemo(() => {
    void bump
    return localStorageRegistry.map((entry) => {
      const raw = window.localStorage.getItem(entry.key)
      return {
        ...entry,
        size: byteSize(raw),
        present: raw !== null,
        summary: summaries[entry.key] ?? (entry.key.startsWith("tyrotrade-cbot-") ? raw ?? undefined : undefined),
      }
    })
  }, [summaries, bump])

  const totalSize = entries.reduce((sum, e) => sum + e.size, 0)
  const presentCount = entries.filter((e) => e.present).length

  function refresh() {
    setBump((b) => b + 1)
    toast.success(t("settings.general.toast.refreshed"))
  }

  function clearKey(key) {
    window.localStorage.removeItem(key)
    setBump((b) => b + 1)
    toast.success(t("settings.general.toast.cleared").replace("{key}", key))
  }

  function clearAll() {
    for (const entry of localStorageRegistry) window.localStorage.removeItem(entry.key)
    setBump((b) => b + 1)
    toast.success(t("settings.general.toast.clearedAll"))
    setTimeout(() => window.location.reload(), 600)
  }

  return (
    <div className="space-y-8">
      <Group>
        <Row label={t("settings.general.storage.total")} hint={`${presentCount} / ${entries.length}`}>
          <span className="font-mono text-sm font-semibold tabular-nums">{formatSize(totalSize)}</span>
        </Row>
      </Group>

      <Group label={t("settings.general.storage.sectionTitle")} footer={t("settings.general.storage.note")}>
        {entries.map((entry) => (
          <Row
            key={entry.key}
            label={t(entry.labelKey)}
            hint={
              <span className="flex min-w-0 flex-wrap gap-x-2">
                <span className="truncate">
                  {entry.present ? entry.summary ?? entry.key : t("settings.general.storage.empty")}
                </span>
                <code className="font-mono text-[0.625rem] text-muted-foreground/70">{entry.key}</code>
              </span>
            }
            labelClassName={entry.present ? undefined : "opacity-60"}
          >
            <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
              {formatSize(entry.size)}
            </span>
            <button
              type="button"
              disabled={!entry.present}
              onClick={() => clearKey(entry.key)}
              aria-label={`${t("settings.general.storage.clearEntry")}: ${t(entry.labelKey)}`}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition hover:bg-foreground/[0.06] hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-30 pointer-coarse:size-11"
            >
              <HugeiconsIcon icon={Delete02Icon} className="size-4" strokeWidth={1.8} />
            </button>
          </Row>
        ))}
      </Group>

      <div className="flex flex-wrap gap-2 px-1">
        <Button type="button" variant="outline" size="sm" onClick={refresh}>
          <HugeiconsIcon icon={Refresh01Icon} className="size-4" strokeWidth={1.8} />
          {t("settings.general.storage.refresh")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={clearAll}
        >
          <HugeiconsIcon icon={Delete02Icon} className="size-4" strokeWidth={1.8} />
          {t("settings.general.storage.clearAll")}
        </Button>
      </div>
    </div>
  )
}
