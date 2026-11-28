import { formatComputedAt } from "@/lib/alertsMail"
import { useLocale } from "@/hooks/useLocale"

/**
 * Panelin kendi onay kutusu (ölçü ve renk taslaktan; ortak `Checkbox` değil). `checked`: true, false ya da
 * "mixed". Bir `<label>` içinde durur: satırın tamamı dokunma hedefidir.
 */
export function PickBox({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="al-cb"
      onClick={(e) => {
        e.preventDefault()
        onChange(checked !== true)
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={checked === "mixed" ? "M6 12h12" : "M5 12l5 5L19 7"} />
      </svg>
    </button>
  )
}

/**
 * Bildirim panelinin özeti: ayın toplam aşımı, kaç merkez, kaçının bütçesi yok, hesabın yaşı.
 * Rakamlar satırların toplamıdır (`overrunUsd`); ikinci bir hesap açılmaz. Altındaki satır postaya
 * girecek satırları topluca seçer (yalnız gönderilecek bir tablo varken çizilir).
 */
export function AlertsSummary({ items, at, picked, onPickAll, onOpenSource }) {
  const { t, locale } = useLocale()
  const total = items.reduce((sum, a) => sum + (a.overrunUsd || 0), 0)
  const noBudget = items.filter((a) => !(a.hasBudget ?? a.budgetUsd > 0)).length
  const usd = new Intl.NumberFormat(locale || "tr", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
  return (
    <>
      <div className="al-sum">
        <div>
          <div className="k">{t("alerts.summary.title")}</div>
          <div className="v al-num">{usd.format(total)}</div>
        </div>
        <div className="k" style={{ textAlign: "end" }}>
          {t("alerts.summary.centers", { n: items.length })}
          {noBudget > 0 && (
            <>
              <br />
              {t("alerts.summary.noBudget", { n: noBudget })}
            </>
          )}
        </div>
        <div className="meta">
          <button type="button" onClick={onOpenSource}>{t("alerts.summary.source")}</button>
          {at ? ` · ${t("alerts.computedAt", { ts: formatComputedAt(at, locale) })}` : ""}
        </div>
      </div>
      {onPickAll && (
        <label className="al-pick">
          <PickBox
            checked={picked === items.length ? true : picked === 0 ? false : "mixed"}
            onChange={onPickAll}
            label={t("alerts.mail.pickAllAria")}
          />
          <span className="al-sp">{t("alerts.mail.pickAll", { n: picked, total: items.length })}</span>
          {items.length > 1 && <span>{t("alerts.list.largestFirst")}</span>}
        </label>
      )}
    </>
  )
}
