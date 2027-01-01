import { useCallback, useMemo, useRef, useState } from "react"
import { SentIcon as AnimatedSentIcon } from "@/components/ui/sent"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import { useFavorites } from "@/hooks/useFavorites"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { AgentQuickAsk } from "@/features/dashboard/AgentQuickAsk"
import { RequestDetailDialog } from "@/features/dashboard/RequestDetailDialog"
import { causeNoteLazy } from "@/lib/errorCause"
import { notify } from "@/lib/notify"
import { useAppLock, useMyPendingRequests } from "@/hooks/useAuthorizations"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { AGENT_BRAND, agentDisplayName } from "@/lib/agentName"
import { createRequest } from "@/lib/authorizations"
import { isMsalConfigured, msalInstance } from "@/lib/msal"
import { ConfigAlert } from "./ConfigAlert"
import { LauncherCard } from "./LauncherCard"
import { LauncherSection as Section } from "./LauncherSection"
import { Vitrin, vitrindeVar } from "./vitrin/Vitrin"
import { useNavigate } from "react-router-dom"
import { openAppUrl } from "@/lib/appLink"

export function LauncherCatalog({ onOpenChat, onlyFavorites = false, id = "apps" }) {
  const { t, locale } = useLocale()
  const { agents, aiApps, businessApps, error: configError } = useConfig()
  const { isFavorite, toggle } = useFavorites()
  const [quickAsk, setQuickAsk] = useState(null)

  const navigate = useNavigate()
  const lock = useAppLock()
  const pendingReq = useMyPendingRequests(lock.enabled)
  const [requesting, setRequesting] = useState(null)
  const [confirmApp, setConfirmApp] = useState(null)
  const [detailReq, setDetailReq] = useState(null)
  const [note, setNote] = useState("")
  const sendRef = useRef(null)

  function openRequest(app) {
    setNote("")
    setConfirmApp(app)
  }

  async function sendRequest(name) {
    if (requesting) return
    const upn = isMsalConfigured ? (msalInstance.getActiveAccount()?.username ?? null) : null
    if (!upn) return
    setRequesting(name)
    try {
      const { created, row } = await createRequest(upn, name, note)
      pendingReq.markPending(name, row)
      notify.success(created ? t("lock.requested") : t("lock.alreadyRequested"))
    } catch (err) {
      notify.error(t("lock.requestFailed"), {
        description: await causeNoteLazy(t, "dataverse", err),
      })
    } finally {
      setRequesting(null)
      setConfirmApp(null)
    }
  }

  const { isPending } = pendingReq
  const rankByAccess = useCallback(
    (name) => {
      if (!lock.isLocked(name)) return 0
      return isPending(name) ? 1 : 2
    },
    [lock, isPending],
  )

  const orderedAgents = useMemo(
    () => [...agents].sort((a, b) => rankByAccess(a.name) - rankByAccess(b.name)),
    [agents, rankByAccess],
  )
  const orderedAiApps = useMemo(
    () => [...aiApps].sort((a, b) => rankByAccess(a.name) - rankByAccess(b.name)),
    [aiApps, rankByAccess],
  )

  const agentSubtitle =
    locale === "tr" ? "Sohbet başlat ve sorularını sor" : "Start a chat and ask your questions"

  const shownAgents = onlyFavorites
    ? orderedAgents.filter((a) => isFavorite("agent", a))
    : orderedAgents
  const shownAiApps = onlyFavorites
    ? orderedAiApps.filter((a) => isFavorite("aiApp", a))
    : orderedAiApps
  const shownBusiness = onlyFavorites
    ? businessApps.filter((a) => isFavorite("businessApp", a))
    : businessApps
  const vitrin = shownAiApps.length > 0 && shownAiApps.every((a) => vitrindeVar(a) && !lock.isLocked(a.name))
  const nothingShown = !shownAgents.length && !shownAiApps.length && !shownBusiness.length

  return (
    <>
      <div id={id} className="flex flex-col gap-10 scroll-mt-20">
        {
}
        {onlyFavorites && nothingShown && (
          <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-[0.8125rem] text-muted-foreground">
            {t("myspace.apps.noFavorites")}
          </p>
        )}
        {(shownAgents.length > 0 || (configError && !onlyFavorites)) && (
          <Section
            first
            title={t("launcher.agents.title")}
            subtitle={t("launcher.agents.subtitle")}
          >
            {configError && <ConfigAlert error={configError} />}
            {shownAgents.map((agent, i) => (
              <LauncherCard
                key={agent.id}
                iconName={agent.iconName}
                logo={agent.logo}
                title={agentDisplayName(agent.name)}
                brand={AGENT_BRAND}
                subtitle={agent.description || agentSubtitle}
                onClick={() => onOpenChat?.(agent.id)}
                locked={lock.isLocked(agent.name)}
                request={pendingReq.getRequest(agent.name)}
                onRequest={() => openRequest(agent)}
                onShowRequest={() =>
                  setDetailReq({ app: agent, request: pendingReq.getRequest(agent.name) })
                }
                onContextMenu={(e) => {
                  e.preventDefault()
                  setQuickAsk({ agent, anchor: { x: e.clientX, y: e.clientY } })
                }}
                index={i}
                favorite={isFavorite("agent", agent)}
                onToggleFavorite={() => toggle("agent", agent)}
              />
            ))}
          </Section>
        )}

        {vitrin && (
          <Vitrin
            title={t("launcher.aiApps.title")}
            apps={shownAiApps}
            isFavorite={(app) => isFavorite("aiApp", app)}
            onToggleFavorite={(app) => toggle("aiApp", app)}
          />
        )}

        {shownAiApps.length > 0 && !vitrin && (
          <Section title={t("launcher.aiApps.title")} subtitle={t("launcher.aiApps.subtitle")}>
            {shownAiApps.map((app, i) => (
              <LauncherCard
                key={app.id}
                iconName={app.iconName}
                logo={app.logo}
                title={agentDisplayName(app.name)}
                brand={AGENT_BRAND}
                subtitle={app.description}
                onClick={() => openAppUrl(app.url, navigate)}
                locked={lock.isLocked(app.name)}
                request={pendingReq.getRequest(app.name)}
                onRequest={() => openRequest(app)}
                onShowRequest={() =>
                  setDetailReq({ app, request: pendingReq.getRequest(app.name) })
                }
                index={i}
                accent="ai"
                favorite={isFavorite("aiApp", app)}
                onToggleFavorite={() => toggle("aiApp", app)}
              />
            ))}
          </Section>
        )}

        {
}
        {shownBusiness.length > 0 && (
          <Section
            title={t("launcher.businessApps.title")}
            subtitle={t("launcher.businessApps.subtitle")}
          >
            {shownBusiness.map((app, i) => (
              <LauncherCard
                key={app.id}
                iconName={app.iconName}
                logo={app.logo}
                title={app.name}
                subtitle={app.description}
                onClick={() => openAppUrl(app.url, navigate)}
                index={i}
                accent="business"
                favorite={isFavorite("businessApp", app)}
                onToggleFavorite={() => toggle("businessApp", app)}
              />
            ))}
          </Section>
        )}
      </div>

      {
}
      {
}
      <Dialog open={!!confirmApp} onOpenChange={(o) => !o && setConfirmApp(null)}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          <div className="flex flex-col items-stretch sm:flex-row">
            {
}
            <div className="relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-soft/70 via-brand-soft/25 to-transparent py-4 sm:w-[10rem] sm:py-0">
              <BrandOrb
                surface="dashboard"
                state={requesting ? "thinking" : "idle"}
                expressive
                size={104}
              />
            </div>

            <div className="min-w-0 flex-1 p-5">
              <DialogHeader className="space-y-1.5 text-left">
                <DialogTitle className="text-[1.0625rem] leading-tight tracking-[-0.01em]">
                  {t("lock.confirm.title")}
                </DialogTitle>
                <DialogDescription className="text-[0.8125rem] leading-snug">
                  {t("lock.confirm.body")}
                </DialogDescription>
              </DialogHeader>

              {
}
              {confirmApp && (
                <div className="mt-3.5 inline-flex max-w-full items-center gap-2 rounded-xl border border-brand/20 bg-brand-soft/40 py-1.5 pl-1.5 pr-3">
                  <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-brand-on-ramp">
                    <IconOrLogo
                      iconName={confirmApp.iconName}
                      logo={confirmApp.logo}
                      className="size-3.5"
                    />
                  </span>
                  <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-brand-on-soft">
                    {confirmApp.name}
                  </span>
                </div>
              )}

              {
}
              <div className="mt-4 space-y-1.5">
                <label
                  htmlFor="lock-request-note"
                  className="block text-[0.75rem] font-medium text-foreground/[0.78]"
                >
                  {t("lock.note.label")}
                </label>
                <Textarea
                  id="lock-request-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={!!requesting}
                  rows={3}
                  maxLength={2000}
                  placeholder={t("lock.note.placeholder")}
                  className="resize-none text-[0.8125rem]"
                />
                <p className="text-[0.6875rem] leading-snug text-muted-foreground">
                  {t("lock.note.hint")}
                </p>
              </div>

              <DialogFooter className="mt-5 gap-2 sm:gap-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirmApp(null)}
                  disabled={!!requesting}
                >
                  {t("lock.confirm.cancel")}
                </Button>
                <Button
                  onClick={() => sendRequest(confirmApp?.name)}
                  onMouseEnter={() => sendRef.current?.startAnimation?.()}
                  onMouseLeave={() => sendRef.current?.stopAnimation?.()}
                  disabled={!!requesting}
                  className="gap-1.5 bg-brand-fill-deep text-white hover:bg-brand-fill-deep"
                >
                  <AnimatedSentIcon
                    ref={sendRef}
                    size={15}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  {t("lock.confirm.send")}
                </Button>
              </DialogFooter>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <RequestDetailDialog detail={detailReq} onClose={() => setDetailReq(null)} />

      {quickAsk && (
        <AgentQuickAsk
          agent={quickAsk.agent}
          anchor={quickAsk.anchor}
          onClose={() => setQuickAsk(null)}
        />
      )}
    </>
  )
}
