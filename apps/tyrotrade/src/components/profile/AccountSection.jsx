import { useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Logout01Icon from "@hugeicons/core-free-icons/Logout01Icon"
import { Button } from "@/components/ui/button"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import {
  clearMyProfileCache,
  useMyManagerName,
  useMyProfileDetails,
} from "@/hooks/useMyProfileDetails"
import { useSignOut } from "@/hooks/useSignOut"
import { STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { Group, Row, SkeletonRows, StatusChip, ValueRow } from "./rows"

// İş/okul hesabının Microsoft "Hesabım" portalı (parola, güvenlik bilgisi, cihazlar).
const MS_ACCOUNT_URL = "https://myaccount.microsoft.com"

/**
 * Hesap — tyro'nun Profilim'iyle aynı dil: Graph `/me` kaydı satır satır (salt okunur), giriş
 * adresi kopyalanabilir, altta uygulamadaki rol ve dizin eşleşmesi.
 *
 * Graph susarsa satırlar çizilmez: boş bir "Departman —" satırı, bilmediğimizi değil kişinin
 * departmanı olmadığını söylerdi. Dizin maili UPN'den FARKLIYSA ikisi birlikte yazılır, çünkü
 * yetki UPN ile eşleşiyor (bkz. `docs/features/yetkiler.md`); aynıysa tek satır.
 */
export function AccountSection() {
  const [attempt, setAttempt] = useState(0)
  // Tekrar denemede önbellek boşaltılıp bölüm yeniden kurulur: kanca baştan sorar.
  function retry() {
    clearMyProfileCache()
    setAttempt((n) => n + 1)
  }
  return <AccountBody key={attempt} onRetry={retry} />
}

function AccountBody({ onRetry }) {
  const { t } = useLocale()
  const me = useMe()
  const access = useAccess()
  const { accounts } = useMsal()
  const { status, details } = useMyProfileDetails()
  const manager = useMyManagerName()
  const signOut = useSignOut()

  const signedIn = isMsalConfigured && accounts.length > 0
  const loading = signedIn && !details && status === STATUS.unauthenticated
  const failed = signedIn && !details && (status === STATUS.error || status === STATUS.denied)
  const upn = access.identity || me.email || ""
  const directoryMail = details?.mail ?? ""
  const mailDiffers =
    directoryMail && upn && directoryMail.trim().toLowerCase() !== upn.trim().toLowerCase()

  const matched = access.personId !== null
  const verified = matched && access.verified

  return (
    <div className="space-y-8">
      <Group label={t("profile.account.groupPerson")} footer={t("profile.account.source")}>
        <ValueRow label={t("profile.account.name")} value={me.fullName} />
        {loading ? <SkeletonRows count={3} /> : null}
        {details ? (
          <>
            <ValueRow label={t("profile.field.jobTitle")} value={details.jobTitle} />
            <ValueRow label={t("profile.field.department")} value={details.department} />
            <ValueRow label={t("profile.field.office")} value={details.officeLocation} />
          </>
        ) : null}
        <ValueRow label={t("profile.account.manager")} value={manager} />
        {failed ? (
          <Row label={t("profile.account.loadError")} hint={t("profile.account.loadErrorHint")}>
            <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
              {t("profile.account.retry")}
            </Button>
          </Row>
        ) : null}
      </Group>

      <Group
        label={t("profile.account.groupContact")}
        footer={mailDiffers ? t("profile.mailDiffers") : null}
      >
        <ValueRow label={t("profile.account.upn")} value={upn} copy href={`mailto:${upn}`} />
        {mailDiffers ? (
          <ValueRow label={t("profile.field.mail")} value={directoryMail} copy />
        ) : null}
        {details?.phone ? (
          <ValueRow
            label={t("profile.field.phone")}
            value={details.phone}
            copy
            href={`tel:${details.phone.replace(/\s+/g, "")}`}
          />
        ) : null}
      </Group>

      {/* Uygulamadaki yeri: rol ve kimliğin kütükle eşleşmesi. Uyarının sebebi ekranda yazılır
          (dokunmatikte balon açılmaz) — "kimlik eşleşmezse kapıda kalırsın" bu bölümün en
          pahalı bilgisi. */}
      <Group
        label={t("profile.account.groupApp")}
        footer={
          verified ? null : matched ? t("access.my.unverified") : t("access.my.notMatched")
        }
      >
        <Row label={t("profile.account.role")}>
          <span className="text-sm font-semibold text-foreground">
            {t(access.isAdmin ? "profile.account.roleAdmin" : "profile.account.roleUser")}
          </span>
        </Row>
        <Row label={t("profile.account.directory")}>
          <StatusChip tone={verified ? "success" : "warning"}>
            {t(verified ? "profile.verified" : matched ? "profile.unverified" : "profile.notMatched")}
          </StatusChip>
        </Row>
        {/* Parola, MFA ve cihazlar uygulamada değil, Microsoft'un kendi hesap sayfasında. */}
        <a
          href={MS_ACCOUNT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 pointer-coarse:min-h-14"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-foreground">{t("profile.account.msAccount")}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {t("profile.account.msAccountHint")}
            </span>
          </span>
          <HugeiconsIcon
            icon={ArrowUpRight01Icon}
            className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
            strokeWidth={2}
            aria-hidden="true"
          />
        </a>
      </Group>

      {/* Hesap sayfasının sonunda çıkış (Apple Kimliği kalıbı); menüdeki gibi nötr, yıkıcı değil. */}
      <Group>
        <button
          type="button"
          onClick={signOut}
          className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-start text-sm text-foreground outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60 active:bg-foreground/[0.06] pointer-coarse:min-h-14"
        >
          <HugeiconsIcon
            icon={Logout01Icon}
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.8}
          />
          {t("user.signout")}
        </button>
      </Group>
    </div>
  )
}
