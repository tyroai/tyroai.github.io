import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { useLocale } from "@/hooks/useLocale"
import { Block, Chip, Chips, Muted, Note, PeopleList, Shell, ValueChip, ViaBreakdown } from "./DetailParts"
import { PersonDetail } from "./PersonDetail"

/**
 * ⚠️ KABA İŞARETÇİ SINIFLARI LİTERAL YAZILIR, DEĞİŞKENDEN KURULMAZ.
 *
 * Tailwind kaynağı METİN olarak tarar: `${COARSE}:min-h-9` gibi bir
 * şablon ifadesi hiçbir sınıf üretmez ve kural SESSİZCE ÖLÜ kalır —
 * ölçüldü, `dist` içinde tek bir `pointer: coarse` bloğu bile çıkmadı
 * ve dokunma hedefleri olduğu gibi kaldı. `pointer-coarse:` varyantı
 * Tailwind v4'te YOK, o yüzden bu dosyadaki `[@media(pointer:coarse)]:`
 * önekleri elle ve tam olarak yazılıdır.
 */

/**
 * Seçili varlığın tam profili.
 *
 * ─── ÇAPRAZ REFERANSLAR TIKLANABİLİR ─────────────────────────────────────
 * Detaydaki her ad bir BAĞLANTIdır: kişinin merkezine basmak merceği
 * merkeze çevirip onu seçer, merkezin kişisine basmak geri getirir. Matrisin
 * iki yönü arasındaki mesafe böylece tek tık olur — bu ekranın var oluş
 * sebebi de tam olarak o mesafeydi.
 *
 * 2026-08-29'da matrisin EKSİK İKİ KENARI eklendi: rol ↔ sayfa. Sayfa
 * kartı artık o sayfayı açan ROLLERİ ve sayfaya ait olup onu AÇMAYAN
 * izinleri (`vessels.edit` — 17 kişi, hiçbir mercekte görünmüyordu)
 * yazıyor; rol kartı da rolün AÇTIĞI sayfaları. Ham izin dizesi
 * (`vessels.view`) bir sayfa adı değildir ve okuyanın kafasında o çeviriyi
 * yapmasını beklemek, ekranın işini kullanıcıya devretmekti.
 *
 * ─── ÖNCE ÖZET, SONRA KANIT ──────────────────────────────────────────────
 * Başlığın altında 2–3 rakamlık bir özet şeridi var. Öncesinde "bu kişi ne
 * kadarını görüyor" sorusunu cevaplamak için üç bloğu birden okumak
 * gerekiyordu; özet cevabı verir, bloklar kanıtı.
 *
 * ─── ADMİN İSTİSNASI HER YERDE YAZILIR ───────────────────────────────────
 * Yönetici her sayfayı ve her merkezi görür. Bunu yalnızca kişi kartında
 * söylemek yetmez: merkez kartında "3 kişi" yazarken 12 yöneticinin de o
 * satırları gördüğünü okumayan bir denetçi eksik sayar.
 */
export function SecurityDetail({ audit, view, row, onNavigate }) {
  const { t, locale } = useLocale()

  if (view === "people") {
    const person = audit.people.find((p) => p.id === row.id)
    return person ? <PersonDetail audit={audit} person={person} onNavigate={onNavigate} /> : null
  }

  if (view === "routes") {
    const route = audit.routes.find((r) => r.id === row.id)
    if (!route) return null
    return (
      <Shell
        icon={File01Icon}
        title={t(route.labelKey)}
        subtitle={`/${route.id}`}
        badges={[
          route.adminOnly && { text: t("security.badge.adminOnly"), tone: "brand" },
          route.openToAll && { text: t("security.badge.openToAll"), tone: "default" },
        ].filter(Boolean)}
        stats={[
          { value: route.people.length, total: audit.people.length, unitKey: "security.unit.people" },
          { value: route.roles.length, unitKey: "security.unit.roles" },
          {
            value: (route.permission ? 1 : 0) + route.extraPermissions.length,
            unitKey: "security.unit.permissions",
          },
        ]}
        copyText={[
          `${t(route.labelKey)} (/${route.id})`,
          `${t("security.detail.permission")}: ${route.permission ?? t("security.route.noPermission")}`,
          `${t("security.detail.grantedBy")}: ${route.roles.map((r) => r.label).join(", ") || "—"}`,
          `${t("security.detail.whoCanOpen")} (${route.people.length}): ${route.people
            .map((p) => p.name)
            .join(", ")}`,
        ].join("\n")}
      >
        <Block icon={ShieldKeyIcon} title={t("security.detail.permission")}>
          {route.permission ? (
            <ValueChip>
              {route.permission}
            </ValueChip>
          ) : route.adminOnly ? (
            <Note tone="info" text={t("security.detail.adminOnlyNote")} />
          ) : (
            <Note tone="info" text={t("security.detail.openNote")} />
          )}
        </Block>

        {/* ── Bu sayfayı açan ROLLER ──
            "Kimler açıyor" sorusunun cevabı bir kişi listesidir, ama
            yöneticinin gerçekten sorduğu "NEDEN bu kadar kişi" ve cevabı
            roldür. Yönetici listede yok (bkz. `audit.ts`) — her satırda
            tekrarlayan bir gerçek, blok altındaki tek satırda bir kez
            yazılı. */}
        {route.permission && (
          <Block icon={ShieldKeyIcon} title={t("security.detail.grantedBy")} count={route.roles.length}>
            {route.roles.length === 0 ? (
              <Muted text={t("security.detail.noRoleGrants")} />
            ) : (
              <Chips>
                {route.roles.map((r) => (
                  <Chip key={r.id} onClick={() => onNavigate("roles", r.id)}>
                    {r.label}
                  </Chip>
                ))}
              </Chips>
            )}
          </Block>
        )}

        <Block icon={UserGroupIcon} title={t("security.detail.whoCanOpen")} count={route.people.length}>
          {/* ⚠️ KIRILIM ŞART: Sabit Giderler'i 36 kişi açıyor ama sayfayı
              açan rolün 7 üyesi var. Aradaki fark merkez tablosunun ÖRTÜK
              izni (22) ve yönetici muafiyeti (7); kırılım olmadan rol
              listesi ile kişi sayısı birbirini yalanlıyor gibi okunuyordu.
              (Ölçüldü 2026-08-29: 7 + 22 + 7 = 36.) */}
          <ViaBreakdown counts={route.viaCounts} t={t} />
          <PeopleList people={route.people} onNavigate={onNavigate} t={t} />
        </Block>

        {/* ── Sayfaya ait olup onu AÇMAYAN izinler ──
            `vessels.edit` hiçbir mercekte görünmüyordu: `ROUTE_PERMISSION`da
            geçmiyor, yani Sayfalar listesine düşmüyor; Roller merceğinde ise
            yalnız ham bir dize olarak duruyordu. "Sefer Takibi'ni kimler
            DÜZENLEYEBİLİR" gerçek bir soru ve cevabı 17 kişi. */}
        {route.extraPermissions.length > 0 && (
          <Block
            icon={ShieldKeyIcon}
            title={t("security.detail.extras")}
            count={route.extraPermissions.length}
          >
            <div className="space-y-3">
              {route.extraPermissions.map((extra) => (
                <div
                  key={extra.permission}
                  className="space-y-2 rounded-2xl bg-muted/40 p-3.5 dark:bg-white/[0.04]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.78125rem] font-semibold">{t(extra.labelKey)}</span>
                    <ValueChip>
                      {extra.permission}
                    </ValueChip>
                    {extra.roles.map((r) => (
                      <Chip key={r.id} onClick={() => onNavigate("roles", r.id)}>
                        {r.label}
                      </Chip>
                    ))}
                  </div>
                  <PeopleList people={extra.people} onNavigate={onNavigate} t={t} />
                </div>
              ))}
            </div>
          </Block>
        )}
      </Shell>
    )
  }

  if (view === "centers") {
    const center = audit.centers.find((c) => c.label === row.id)
    if (!center) return null
    const fullAccess = audit.people.filter((p) => p.allCenters)
    return (
      <Shell
        icon={Building03Icon}
        title={center.label}
        subtitle={center.rawNames.join(" · ")}
        badges={[
          center.people.length === 0 && { text: t("security.badge.nobody"), tone: "warn" },
        ].filter(Boolean)}
        stats={[
          { value: center.people.length, unitKey: "security.unit.people", warn: center.people.length === 0 },
          // İKİNCİ RAKAM ŞART: "0 kişi" tek başına "bu merkezin satırlarını
          // kimse görmüyor" diye okunur, oysa 14 kişi tüm merkezleri
          // görüyor. Ayrı bir etiket taşır — ilkiyle aynı birimi kullanmak
          // ("kişi · yönetici") iki rakamı aynı kümeden sanma riski.
          { value: fullAccess.length, unitKey: "security.unit.fullAccess" },
        ]}
        copyText={[
          `${center.label} (${center.rawNames.join(" · ")})`,
          `${t("security.detail.whoSees")} (${center.people.length}): ${
            center.people.map((p) => p.name).join(", ") || "—"
          }`,
          t("security.detail.plusFullAccess").replace("{n}", fullAccess.length),
        ].join("\n")}
      >
        {center.aliasRaw.length > 0 && (
          <Note
            tone="info"
            text={t("security.detail.aliasNote").replace("{names}", center.aliasRaw.join(", "))}
          />
        )}

        <Block icon={UserGroupIcon} title={t("security.detail.whoSees")} count={center.people.length}>
          {center.people.length === 0 ? (
            <Muted text={t("security.detail.nobodyNote")} />
          ) : (
            <PeopleList people={center.people} onNavigate={onNavigate} t={t} />
          )}
        </Block>

        <p lang={locale} className="text-[0.71875rem] leading-relaxed text-muted-foreground">
          {t("security.detail.plusFullAccess").replace("{n}", fullAccess.length)}
        </p>
      </Shell>
    )
  }

  const role = audit.roles.find((r) => r.id === row.id)
  if (!role) return null
  const members = audit.people.filter((p) => p.roles.some((r) => r.id === role.id))
  return (
    <Shell
      icon={ShieldKeyIcon}
      title={role.label}
      subtitle={role.id}
      badges={[role.everyone && { text: t("security.badge.everyone"), tone: "default" }].filter(
        Boolean,
      )}
      stats={[
        { value: members.length, total: audit.people.length, unitKey: "security.unit.members" },
        { value: role.routeIds.length, total: audit.routes.length, unitKey: "security.unit.pages" },
        {
          // "Tüm izinler" bir sayı değil ama SAYILABİLİR: sözlüğün tamamı.
          // Kelimeyle ("tümü") yazmak, yanındaki iki rakamla aynı hizada
          // duran bir metin bırakırdı; rakam kıyaslanabilir.
          value:
            role.grants === "all"
              ? Object.keys(audit.permissionLabelKey).length
              : role.grants.length,
          unitKey: "security.unit.permissions",
        },
      ]}
      copyText={[
        `${role.label} (${role.id})`,
        `${t("security.detail.grants")}: ${
          role.grants === "all" ? t("security.role.allPermissions") : role.grants.join(", ")
        }`,
        `${t("security.detail.opensPages")}: ${role.routeIds
          .map((id) => t(audit.routes.find((r) => r.id === id)?.labelKey ?? id))
          .join(", ")}`,
        `${t("security.detail.members")} (${members.length}): ${members.map((p) => p.name).join(", ")}`,
      ].join("\n")}
    >
      <Block icon={File01Icon} title={t("security.detail.grants")}>
        {role.grants === "all" ? (
          <Note tone="info" text={t("security.detail.allPermissionsNote")} />
        ) : (
          <Chips>
            {role.grants.map((g) => (
              <ValueChip key={g}>{g}</ValueChip>
            ))}
          </Chips>
        )}
      </Block>

      {/* ── Açtığı sayfalar ──
          Yukarıdaki blok ham izin dizesini basıyor (`vessels.view`) ve o bir
          SAYFA ADI değil: rolü okuyan kişi çeviriyi kafasında yapmak
          zorundaydı. Bu blok aynı şeyi uygulamanın dilinde söyler ve her
          satır Sayfalar merceğine gider. */}
      <Block
        icon={File01Icon}
        title={t("security.detail.opensPages")}
        count={role.routeIds.length}
      >
        {role.routeIds.length === 0 ? (
          <Muted text={t("security.detail.opensNothing")} />
        ) : (
          <Chips>
            {role.routeIds.map((id) => (
              <Chip key={id} onClick={() => onNavigate("routes", id)}>
                {t(audit.routes.find((r) => r.id === id)?.labelKey ?? id)}
              </Chip>
            ))}
          </Chips>
        )}
      </Block>

      <Block icon={UserGroupIcon} title={t("security.detail.members")} count={members.length}>
        {role.everyone && <Note tone="info" text={t("security.detail.everyoneNote")} />}
        <PeopleList people={members} onNavigate={onNavigate} t={t} />
      </Block>
    </Shell>
  )
}
