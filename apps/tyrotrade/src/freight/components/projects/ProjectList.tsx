import * as React from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { motion } from "motion/react";
import { Layers } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
import { ProjectCard } from "./ProjectCard";
import { ProjectQuickAsk } from "./ProjectQuickAsk";
import { ProjectEditDialog } from "@/freight/components/projects/ProjectEditDialog";
import { refreshProject } from "@/freight/lib/dataverse/refreshProject";
import { startRefreshToast } from "@/lib/refreshToast";
import { CellContextMenu } from "@/freight/components/common/CellContextMenu";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import type { Project } from "@/freight/lib/dataverse/entities";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { useAccess } from "@/hooks/useAccess";
import { can, PERMISSIONS } from "@/access";
import { cn } from "@/lib/utils";

/** Width-toggle easing for the search ↔ segment expand/collapse. Short
 *  so any framer `layout` size interpolation reads as a snap-with-ease,
 *  not a slow morph. */
const TOGGLE_TRANSITION = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

interface ProjectListProps {
  /** Already-filtered project list — Vessel Projects page applies the
   *  unified `applyProjectFilter` upstream and passes the result here. */
  projects: Project[];
  /** Total before filtering — used for the count badge "X / Y" */
  totalCount?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Slot rendered to the right of the search input — Vessel Projects
   *  passes the AdvancedFilter trigger here. Optional so other callers
   *  can keep the header search-only. */
  filterTrigger?: React.ReactNode;
  /** Slot rendered between the search input and `filterTrigger` —
   *  Vessel Projects uses this for the segment quick-pick so the
   *  most common filter dimension is one click away without
   *  opening the full AdvancedFilter popover. When provided, the search
   *  box + segment collapse into a mutually-exclusive expand/collapse
   *  toggle (one expanded, the other an icon). */
  segmentTrigger?: React.ReactNode;
  /** How many segments are currently selected — drives the active-value
   *  dot on the segment's collapsed icon so the user sees a filter is
   *  live even while it's collapsed. */
  segmentSelectedCount?: number;
}

/**
 * Stateless search + select list of projects. The categorical /
 * period filtering happens at the page level via the unified
 * `AdvancedFilter` + `PeriodFilter` components, so this component
 * only deals with the free-text search box and the card stack.
 */
export function ProjectList({
  projects,
  totalCount,
  selectedId,
  onSelect,
  filterTrigger,
  segmentTrigger,
  segmentSelectedCount,
}: ProjectListProps) {
  const accent = useBrandAccent();
  const { t } = useLocale();
  // Telefonda kısa yer tutucu; tamamı kutunun adında.
  const phone = useMediaQuery("(max-width: 639.98px)");
  const [query, setQuery] = React.useState("");
  // Which of the two quick-fields is expanded. Default "segment" — it's
  // the primary slice for the weekly per-team triage; search starts as
  // a collapsed icon to its left. Only relevant when `segmentTrigger`
  // is supplied; search-only callers ignore it.
  const [activeField, setActiveField] = React.useState<"search" | "segment">(
    "segment"
  );
  const searchRef = React.useRef<HTMLInputElement>(null);
  // Focus the input the moment search expands so the user can type
  // immediately after clicking the collapsed search icon.
  React.useEffect(() => {
    if (activeField === "search") searchRef.current?.focus();
  }, [activeField]);
  const [menu, setMenu] = React.useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);
  /**
   * Düzenlenen projenin NUMARASI — nesnenin kendisi DEĞİL.
   *
   * Nesneyi saklamak, kaydettikten sonra "geri alamama"nın sebebiydi:
   * `projects` önbellek güncellenince yeniden türetiliyor ama state'teki
   * kopya eski değerde donuyordu. Kullanıcı Pending'e çevirip yeniden
   * Düzenle dediğinde hâlâ Completed görüyor ve değeri geri alamıyordu.
   * Numarayı saklayıp her render'da tazesini bulmak bunu yapısal olarak
   * imkânsız kılıyor.
   */
  const [editingNo, setEditingNo] = React.useState<string | null>(null);
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.VESSELS_EDIT);
  // Yetki kaybı (rol listesinden çıkarılma, ikinci hesaba geçiş) açık bir
  // diyaloğu kapatır: `editingNo`'yu koşullu okumak, diyalogu render eden
  // koşulun tek yerde durmasını sağlıyor.
  const editing =
    canEdit && editingNo
      ? (projects.find((p) => p.projectNo === editingNo) ?? null)
      : null;
  const [quickAsk, setQuickAsk] = React.useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);

  // Sort already applied by ProjectsPage (segment ASC + projectNo
  // ASC) so `projects[0]` there matches `visible[0]` here — the
  // page-level auto-select effect depends on this parity. Here we
  // only do free-text search narrowing; order is preserved.
  // Aranacak metin BİR KEZ kurulur, tuş başına değil. Eskiden her harfte 850
  // proje için on alan + satır ürün adları birleştirilip küçültülüyordu;
  // liste değişmediği sürece o metin de değişmiyor.
  const haystacks = React.useMemo(
    () =>
      projects.map((p) =>
        [
          p.projectNo,
          p.projectName,
          p.projectGroup,
          p.vesselPlan?.vesselName,
          p.vesselPlan?.loadingPort.name,
          p.vesselPlan?.dischargePort.name,
          p.vesselPlan?.supplier,
          p.vesselPlan?.buyer,
          p.segment,
          ...p.lines.map((l) => l.productName),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      ),
    [projects],
  );

  // Kutu canlı, süzme ertelenmiş — yazarken kart listesi kilitlenmesin.
  const deferredQuery = React.useDeferredValue(query);

  const visible = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return projects;
    // SIRA korunur: sayfa seviyesindeki otomatik seçim `visible[0]` ile
    // `projects[0]` eşliğine dayanıyor (yukarıdaki nota bakın).
    return projects.filter((_, i) => haystacks[i].includes(q));
  }, [projects, haystacks, deferredQuery]);

  const total = totalCount ?? projects.length;

  // Expanded search field — shared by the toggle layout (segment present)
  // and the plain full-width layout (search-only callers).
  const searchInput = (
    <div className="relative w-full min-w-0">
      <HugeiconsIcon
        icon={Search01Icon}
        size={16}
        strokeWidth={2.25}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-[1]"
        style={{ color: accent.solid }}
      />
      <input
        ref={searchRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t(phone ? "proj.list.searchShort" : "proj.list.searchPlaceholder")}
        aria-label={t("proj.list.searchPlaceholder")}
        className={cn(
          // İkon 16px + yazı 14px (best-practice), pl-10 ile ikon↔metin
          // arası ferah boşluk. Segment quick-pick ile aynı dil.
          "w-full h-9 pl-10 pr-7 rounded-full text-[0.875rem] outline-none",
          "bg-[color-mix(in_oklab,var(--card)_70%,transparent)] backdrop-blur-xl backdrop-saturate-150",
          "ring-1 ring-foreground/15 hover:ring-foreground/30 focus:ring-2 focus:ring-ring",
          "placeholder:text-muted-foreground/70 transition-shadow"
        )}
        style={{
          // Drop shadow inverts with the theme; the inset top line is the
          // glass specular edge, which index.css already themes.
          boxShadow:
            "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)",
        }}
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label={t("proj.list.clearSearch")}
          className="absolute right-2 top-1/2 -translate-y-1/2 size-5 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] z-[1]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );

  /**
   * Kart geri çağırımları SABİT tutulur.
   *
   * Üçü de satır içinde üretiliyordu, yani her render'da yeni birer fonksiyon —
   * ve `ProjectCard`'ın `React.memo`'su prop'ları sığ karşılaştırdığı için bu
   * tek başına memo'yu tamamen etkisiz kılardı. `setQuickAsk`/`setMenu` durum
   * ayarlayıcılarıdır, kimlikleri zaten sabit; `onSelect` ise ProjectsPage'te
   * `useCallback` ile sabitlenmiştir.
   */
  const handleCardClick = React.useCallback(
    (project: Project) => onSelect(project.projectNo),
    [onSelect],
  );
  const handleQuickAsk = React.useCallback(
    (e: React.MouseEvent, project: Project) =>
      setQuickAsk({ project, x: e.clientX, y: e.clientY }),
    [],
  );
  const handleCardMenu = React.useCallback(
    (e: React.MouseEvent, project: Project) =>
      setMenu({ project, x: e.clientX, y: e.clientY }),
    [],
  );

  return (
    <GlassPanel
      tone="default"
      className="rounded-2xl flex flex-col h-full overflow-hidden"
    >
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-sm font-semibold flex shrink-0 items-center gap-2">
            {t("proj.list.title")}
            <span
              className="inline-flex items-center gap-0.5 h-5 px-2 rounded-full text-[0.6875rem] font-bold tabular-nums"
              style={{
                backgroundColor: accent.tint,
                color: accent.solid,
                boxShadow: `inset 0 0 0 1px ${accent.ring}`,
              }}
            >
              {visible.length}
              {visible.length !== total && (
                <span className="opacity-60">/{total}</span>
              )}
            </span>
          </h2>
          {/* Tazelik satırı LİSTE başlığında: operasyonun ana ekranı burası
              ve "veri ne zaman çekildi" sorusunun cevabı — diğer üç freight
              sayfasında olup burada yoktu. */}
          <MirrorFreshness compact />
        </div>
        {segmentTrigger ? (
          // Search ↔ Segment toggle: only ONE is expanded at a time, the
          // other collapses to an icon. Click a collapsed icon to expand
          // it (and collapse the sibling). Search sits left of segment;
          // the AdvancedFilter trigger stays pinned right. framer `layout`
          // animates the width hand-off.
          <div className="flex items-center gap-1.5">
            <motion.div
              layout
              transition={TOGGLE_TRANSITION}
              className={activeField === "search" ? "flex-1 min-w-0" : "shrink-0"}
            >
              {activeField === "search" ? (
                searchInput
              ) : (
                <CollapsedFieldButton
                  label={t("proj.list.search")}
                  hasValue={query.trim().length > 0}
                  accent={accent}
                  onClick={() => setActiveField("search")}
                  icon={
                    <HugeiconsIcon
                      icon={Search01Icon}
                      size={16}
                      strokeWidth={2.25}
                    />
                  }
                />
              )}
            </motion.div>
            <motion.div
              layout
              transition={TOGGLE_TRANSITION}
              className={
                activeField === "segment" ? "flex-1 min-w-0" : "shrink-0"
              }
            >
              {activeField === "segment" ? (
                <div className="w-full min-w-0">{segmentTrigger}</div>
              ) : (
                <CollapsedFieldButton
                  label={t("proj.list.segment")}
                  hasValue={(segmentSelectedCount ?? 0) > 0}
                  accent={accent}
                  onClick={() => setActiveField("segment")}
                  icon={<Layers className="size-4" strokeWidth={2.25} />}
                />
              )}
            </motion.div>
            {filterTrigger}
          </div>
        ) : (
          // Search-only callers: plain full-width search + optional filter.
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">{searchInput}</div>
            {filterTrigger}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-2 pb-3 space-y-1.5">
        {visible.map((p) => (
          <ProjectCard
            key={p.projectNo}
            project={p}
            selected={selectedId === p.projectNo}
            onClick={handleCardClick}
            onQuickAsk={handleQuickAsk}
            onContextMenu={handleCardMenu}
          />
        ))}
        {visible.length === 0 && (
          <div className="text-center text-xs text-muted-foreground py-8">
            {t("proj.list.noResults")}
          </div>
        )}
      </div>

      {menu && (
        <CellContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            {
              key: "ask",
              label: t("proj.card.askInChat"),
              icon: Robot01Icon,
              accent: TYRO_CHAT_TONE.gradient,
              // Menü kapanır ve soru baloncuğu tam AYNI noktada açılır —
              // hover düğmesine basılmış gibi.
              onSelect: () =>
                setQuickAsk({ project: menu.project, x: menu.x, y: menu.y }),
            },
            {
              key: "copy",
              // Kopyalanan şey proje NUMARASI: D365'e, PBI'a ya da bir
              // e-postaya yapıştırılan kimlik odur, adı değil.
              label: t("proj.menu.copyNo"), icon: Copy01Icon,
              done: t("fc.ask.copied"),
              onSelect: () => navigator.clipboard?.writeText(menu.project.projectNo),
            },
            {
              // Düzenle'nin ÜSTÜNDE: önce "bana doğrusunu getir", sonra
              // "değiştireyim". Ters sıra, kullanıcıyı eski veri üzerinde
              // düzenlemeye davet ederdi.
              key: "refresh",
              // Ayraç burada: üsttekiler okur/kopyalar, alttakiler kaydı
              // TAZELER ya da DEĞİŞTİRİR. Gruplamak, yanlış satıra basma
              // ihtimalini düşürüyor.
              separatorBefore: true,
              label: t("proj.menu.refresh"),
              icon: RefreshIcon,
              onSelect: () => {
                const no = menu.project.projectNo;
                // Veri yenileme bildiriminin AYNI yüzeyi: bu da bir
                // yenileme ve kullanıcı için ikisi aynı olay. Sonner'ın
                // stilli açık kartı sayfanın içinde kayboluyordu.
                const toastRef = startRefreshToast({ title: t("proj.refresh.running", { no }) });
                refreshProject(no)
                  .then((r) =>
                    toastRef.success({
                      title: t("proj.refresh.done", { no }),
                      // Ne tazelendiğini yazar: sessiz bir "güncellendi",
                      // gerçekten bir şey gelip gelmediğini söylemiyor.
                      detail: t("proj.refresh.doneBody", { ship: r.ship, lines: r.lines }),
                    }),
                  )
                  .catch((e: unknown) =>
                    toastRef.error({
                      title: t("proj.refresh.failed"),
                      detail: e instanceof Error ? e.message : String(e),
                    }),
                  );
              },
            },
            // EN ALTTA: kaydı DEĞİŞTİREN tek seçenek bu. Üsttekiler
            // okuma/kopyalama; sıralama, yanlışlıkla tıklanması en pahalı
            // olanı en uzağa koyuyor.
            //
            // Yetkisi olmayanda öğe HİÇ ÇİZİLMEZ (devre dışı da değil):
            // devre dışı bir "Düzenle", yetkisi olmayan kullanıcıya her
            // sağ tıkta bir kapı gösterirdi. Sayfayı okuyabilen 39 kişinin
            // yalnız 8'i düzenleyebiliyor, yani bu çoğunluğun hâli.
            // Filtrenin `false`'ları düşürülüyor; `null` bırakmak
            // CellContextMenu'ye boş bir satır çizdirirdi.
            ...(canEdit
              ? [
                  {
                    key: "edit",
                    label: t("proj.menu.edit"),
                    icon: Edit02Icon,
                    onSelect: () => setEditingNo(menu.project.projectNo),
                  },
                ]
              : []),
          ]}
        />
      )}

      <ProjectEditDialog
        project={editing}
        open={canEdit && editingNo !== null}
        onOpenChange={(o) => !o && setEditingNo(null)}
      />

      {quickAsk && (
        <ProjectQuickAsk
          project={quickAsk.project}
          anchor={{ x: quickAsk.x, y: quickAsk.y }}
          onClose={() => setQuickAsk(null)}
          onSelectProject={() => onSelect(quickAsk.project.projectNo)}
        />
      )}
    </GlassPanel>
  );
}

/**
 * Collapsed state of a quick-field (search or segment) — a circular icon
 * button matching the raised/glass aesthetic of the expanded fields.
 * Carries an accent-coloured active dot when the (hidden) field has a
 * live value so the user knows a filter is applied even while collapsed.
 */
function CollapsedFieldButton({
  icon,
  label,
  hasValue,
  onClick,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  hasValue: boolean;
  onClick: () => void;
  accent: ReturnType<typeof useBrandAccent>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "relative h-9 w-9 grid place-items-center rounded-full shrink-0",
        "bg-[color-mix(in_oklab,var(--card)_70%,transparent)] backdrop-blur-xl backdrop-saturate-150",
        "ring-1 ring-foreground/15 hover:ring-foreground/30 transition-shadow"
      )}
      style={{
        boxShadow:
          "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)",
      }}
    >
      <span style={{ color: accent.solid }} className="grid place-items-center">
        {icon}
      </span>
      {hasValue && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card"
          style={{ backgroundColor: accent.solid }}
        />
      )}
    </button>
  );
}
