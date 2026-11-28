import "@/lib/i18n/insight"
import "@/lib/i18n/kadran"
import { useDeferredValue, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { ActionButton } from "@/components/common/ActionButton"
import { CalendarChips } from "@/features/calendar/narrate/CalendarNarrate"
import { NarrateChips } from "@/features/selfservice/narrate/NarrateChips"
import { NarrateField } from "@/components/narrate/NarrateField"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { usePageAccess } from "@/hooks/usePageAccess"
import "@/lib/i18n/selfService"
import { parkNarrated } from "@/lib/narrateHandoff"
import { FlowClose, FlowWindow } from "../../flows/shared/FlowWindow"
import { newItemPath } from "../../welcome/newItems"
import { TELL_KINDS, tellCheck, tellIntent } from "../lib/tellIntent"
import "./tell.css"

const SELF = new Set(["leave", "expense", "advance"])

/**
 * "TYRO'ya anlat" (kürenin menüsü): Self Servis'in ve Takvim'in Anlat'ı tek pencerede. Kişi ne
 * istediğini yazar ya da söyler; TYRO anladıklarını formdaki alanların çipleriyle gösterir, formda
 * doldurulması gerekenleri (eksik) ve uyarıları söyler; "Formu aç" doğru formu bu değerlerle açar
 * (izin · masraf · avans Self Servis'te, toplantı · görev Takvim'de). Gönderim formun kendi
 * denetiminden geçer. Değerler adrese değil belleğe (`lib/narrateHandoff`). Kutu boşken her türden
 * örnek: dokununca kutuya yazılır.
 */
export default function TellWindow({ open, onOpenChange }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const phone = useIsMobile()
  const access = usePageAccess()
  const [text, setText] = useState("")
  const deferred = useDeferredValue(text)
  const inputRef = useRef(null)
  const result = useMemo(
    () => (locale === "tr" ? tellIntent(deferred, { today: startOfToday(), access }) : null),
    [deferred, access, locale],
  )
  const check = tellCheck(result)
  const ready = Boolean(result?.kind)
  const examples = TELL_KINDS.filter(
    (k) => access[k === "meeting" || k === "task" ? "plan" : "selfService"],
  ).map((k) => ({ kind: k, text: t(`kadran.tell.ex.${k}`) }))

  const close = () => {
    setText("")
    onOpenChange(false)
  }
  const go = () => {
    if (!ready) return
    const preset = SELF.has(result.kind)
      ? { values: result.values, rows: result.rows, head: result.head, text: result.text }
      : { values: result.values, text: result.text }
    parkNarrated(result.kind, preset)
    close()
    navigate(newItemPath(result.kind))
  }

  return (
    <FlowWindow
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : close())}
      title={t("kadran.tell.title")}
    >
      <div className="kd-tell">
        {/* Telefonda başlık çekmecenin kendisinde: burada yalnız açıklama. */}
        {phone ? (
          <p className="kd-tell-sub">{t("kadran.tell.sub")}</p>
        ) : (
          <div className="kd-tell-h">
            <span className="kd-tell-ic" aria-hidden="true">
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={1.9} />
            </span>
            <div className="kd-tell-ht">
              <b>{t("kadran.tell.title")}</b>
              <span>{t("kadran.tell.sub")}</span>
            </div>
            <FlowClose onClose={close} />
          </div>
        )}
        <NarrateField
          text={text}
          setText={setText}
          inputRef={inputRef}
          autoFocus
          onSubmit={go}
          canSubmit={ready}
          submitLabel={t("selfService.narrate.open")}
          label={t("kadran.tell.title")}
          examples={examples.map((e) => e.text)}
        />
        <div className="kd-tell-body" aria-live="polite">
          {!text.trim() ? (
            <div className="kd-tell-ex">
              <span className="kd-tell-k">{t("kadran.tell.try")}</span>
              <div className="kd-tell-exl">
                {examples.map((e) => (
                  <ActionButton
                    key={e.kind}
                    size="inline"
                    className="kd-tell-exb"
                    onClick={() => {
                      setText(e.text)
                      inputRef.current?.focus()
                    }}
                  >
                    {e.text}
                  </ActionButton>
                ))}
              </div>
            </div>
          ) : !result ? null : SELF.has(result.kind) || !result.kind ? (
            <NarrateChips result={result} showForm />
          ) : (
            <CalendarChips result={result} />
          )}
          {check.notes.map((k) => (
            <p key={k} className="kd-tell-miss" role="note">
              <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} aria-hidden="true" />
              <span>{t(`kadran.tell.warn.${k}`)}</span>
            </p>
          ))}
          {check.missing.length > 0 && (
            <p className="kd-tell-miss" role="note">
              <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} aria-hidden="true" />
              <span>
                {t("kadran.tell.missing")}{" "}
                {check.missing.map((k) => t(`kadran.tell.f.${k}`)).join(" · ")}
              </span>
            </p>
          )}
        </div>
        <div className="kd-tell-a">
          <ActionButton onClick={close}>{t("kadran.confirm.no")}</ActionButton>
          <ActionButton tone="prominent" disabled={!ready} onClick={go}>
            {t("selfService.narrate.open")}
          </ActionButton>
        </div>
      </div>
    </FlowWindow>
  )
}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
