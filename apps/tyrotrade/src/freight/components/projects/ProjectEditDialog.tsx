import * as React from "react";
import { showResultToast } from "@/lib/refreshToast";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon";
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon";
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/hooks/useLocale";
import { useAccess } from "@/hooks/useAccess";
import { can, PERMISSIONS } from "@/access";
import {
  decodePaymentStatus,
  encodePaymentStatus,
  formatDocAmount,
  formatDocDate,
  type PaymentStatusCode,
} from "@/freight/lib/paymentStatus";
import { patchRecord, SHIP_RELATION_SET } from "@/freight/lib/dataverse/writeClient";
import { readCache, patchCachedRow } from "@/freight/lib/storage/entityCache";
import { DateField } from "@/freight/components/projects/DateField";
import { erpDay, withErpDay } from "@/freight/lib/erpDate";
import type { Project } from "@/freight/lib/dataverse/entities";
import { cn } from "@/lib/utils";

/**
 * Proje düzenleme.
 *
 * **Alanlar KİLİTLİ açılır.** Her satırın sonunda bir kalem var; basılmadan
 * alan yazılamaz ve — bu önemlisi — KAYDEDİLMEZ. Kaydetme koşulu iki
 * şartın birlikte sağlanmasıdır: alan açılmış OLACAK ve değeri değişmiş
 * OLACAK. Yalnızca "değer farklı" ölçütü yeterli değil, çünkü form ham
 * satırdan kuruluyor ve biçim farkı (ör. eski serbest metnin yeni biçime
 * çevrilmiş hâli) kullanıcı hiç dokunmadan "değişmiş" görünebilir. Kalem,
 * niyeti açık hâle getirir: dokunmadığın alan ERP'ye gitmez.
 *
 * Kilitli satır düz METİN gösterir, açık satır gerçek girdi. Açık satırlar
 * marka halkasıyla işaretlenir, yani "kaydedince ne gidecek" soruna
 * bakmadan cevap verilir.
 *
 * Ham satırdan okur, derlenmiş projeden değil: `composeProjects` tarihleri
 * `slice(0,10)` ile kırpıyor ve derlenmiş değeri geri yazmak F&O'daki saati
 * silerdi (test projesinde BL'de 21:00 duruyor). Yalnızca tarih kısmı
 * değişir, saat aynen geri yazılır.
 */

interface Props {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SHIP_ID_FIELD = "mserp_tryaiprojectshiprelationentityid";

/**
 * Zaman çizelgesi — ham alan adlarıyla.
 *
 * İki isim SEZGİYE AYKIRI ve `composeProjects` bunu açıkça uyarıyor: DP-ETA
 * `mserp_arrivaldate`'tir (`tryestimatedtimeofarrival` DEĞİL), DP-NOR ise
 * `mserp_tryarrivalconfirmdate`'tir (`arrivaldate` DEĞİL). Karıştırmak
 * yükleme tarihlerini tahliye alanlarına yazmak demek.
 */
const MILESTONES = [
  { field: "mserp_tryestimatedtimeofarrival", chip: "LP-ETA", key: "lpEta" },
  { field: "mserp_trynoraccepteddate", chip: "LP-NOR", key: "lpNor" },
  { field: "mserp_tryloadstartdate", chip: "LP-SD", key: "lpSd" },
  { field: "mserp_tryloadenddate", chip: "LP-ED", key: "lpEd" },
  { field: "mserp_trydeparturedatebl", chip: "BL", key: "bl" },
  { field: "mserp_arrivaldate", chip: "DP-ETA", key: "dpEta" },
  { field: "mserp_tryarrivalconfirmdate", chip: "DP-NOR", key: "dpNor" },
  { field: "mserp_trydischargestartdate", chip: "DP-SD", key: "dpSd" },
  { field: "mserp_trydischargeenddate", chip: "DP-ED", key: "dpEd" },
];

/** Operasyon durumunun kanonik listesi, sefer sırasına dizili. Alan serbest
 *  metin ve ölçüldü (2026-08-19): 17 farklı değer, aynı durum iki dilde ayrı
 *  satır. Liste dağılmayı durdurur; listede olmayan MEVCUT değer korunur. */
const OPERATION_STATUSES = [
  "Nomination is pending.",
  "Waiting for loading.",
  "Going to the loading dock.",
  "Loading process started.",
  "Loading process completed.",
  "Waiting for discharge.",
  "Heading to the discharge port.",
  "Ship docked at discharge port.",
  "Discharge process started.",
  "Discharge process completed.",
  "Operation cancelled.",
];

function readAmount(input: string): number | null {
  const digits = input.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// İstanbul günü okunur, İstanbul günü yazılır (bkz. erpDate.ts): ilk on
// karakteri kesmek BL/DP tarihini bir gün erken gösterip bir gün geç yazıyordu.
function datePart(raw: unknown): string {
  return erpDay(raw) ?? "";
}

/* ─────────── Düzen parçaları ─────────── */

function Section({
  icon,
  title,
  children,
}: {
  icon: typeof Coins02Icon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <header className="flex items-center gap-2 border-b border-border/60 bg-foreground/[0.025] px-3 py-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-brand/12 text-brand-deep">
          <HugeiconsIcon icon={icon} className="size-3.5" strokeWidth={1.9} />
        </span>
        <h4 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-foreground/75">{title}</h4>
      </header>
      {/* `divide-y`: alanların gözle ayrışması için. Önceki hâlde hepsi aynı
          boşlukta düz duruyordu ve satırı seçmek zordu. */}
      <div className="divide-y divide-border/45">{children}</div>
    </section>
  );
}

/**
 * Tek alan satırı. Kilitliyken değeri METİN olarak gösterir ve sonda kalem
 * durur; açıkken gerçek girdiyi verir ve satır marka halkasıyla işaretlenir.
 */
function EditRow({
  chip,
  label,
  unlocked,
  dirty,
  onToggle,
  display,
  children,
  t,
}: {
  chip?: string;
  label: string;
  unlocked: boolean;
  dirty: boolean;
  onToggle: () => void;
  display: string;
  children: React.ReactNode;
  t: (k: string) => string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2 transition-colors",
        unlocked ? "bg-brand/[0.045]" : "hover:bg-foreground/[0.02]"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {chip && (
          <span className="w-[3.25rem] shrink-0 rounded-md bg-foreground/[0.06] px-1 py-0.5 text-center text-[0.59375rem] font-bold tracking-tight text-foreground/70">
            {chip}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            {label}
            {dirty && <span className="ml-1 text-brand">•</span>}
          </div>
          {unlocked ? (
            <div className="mt-1">{children}</div>
          ) : (
            <div
              className={cn(
                "mt-0.5 truncate text-[0.78125rem] tabular-nums",
                display ? "font-medium text-foreground" : "text-muted-foreground/60"
              )}
            >
              {display || "—"}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-label={unlocked ? t("proj.edit.revert") : t("proj.edit.unlock")}
        title={unlocked ? t("proj.edit.revert") : t("proj.edit.unlock")}
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-lg transition",
          unlocked
            ? "bg-brand/15 text-brand-deep hover:bg-brand/25"
            : "text-muted-foreground/60 hover:bg-accent hover:text-foreground"
        )}
      >
        <HugeiconsIcon icon={unlocked ? Cancel01Icon : PencilEdit02Icon} className="size-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}


function EditForm({
  project,
  rowId,
  raw,
  onOpenChange,
}: {
  project: Project;
  rowId: string;
  raw: Record<string, unknown>;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLocale();
  const canEdit = can(useAccess(), PERMISSIONS.VESSELS_EDIT);

  const currentPayment = typeof raw.mserp_trypaymentstatus === "string" ? raw.mserp_trypaymentstatus : "";
  const currentOpStatus = typeof raw.mserp_tryshipmentstatus === "string" ? raw.mserp_tryshipmentstatus : "";
  const currentNote = typeof raw.mserp_trydescription === "string" ? raw.mserp_trydescription : "";
  const initial = React.useMemo(() => decodePaymentStatus(currentPayment), [currentPayment]);

  const [unlocked, setUnlocked] = React.useState<Set<string>>(() => new Set());
  const [status, setStatus] = React.useState<PaymentStatusCode | "">(initial.status ?? "");
  const [amount, setAmount] = React.useState(initial.balance != null ? String(initial.balance) : "");
  const [docDate, setDocDate] = React.useState(initial.docDate ?? "");
  const [opStatus, setOpStatus] = React.useState(currentOpStatus);
  const [note, setNote] = React.useState(currentNote);
  const [dates, setDates] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(MILESTONES.map((m) => [m.field, datePart(raw[m.field])]))
  );
  const [saving, setSaving] = React.useState(false);

  const isOpen = (k: string) => unlocked.has(k);
  /** Kalem: açar. Çarpı: kapatır VE alanı ilk hâline döndürür — yarım kalmış
   *  bir düzenlemenin sessizce kaydedilmesi diye bir şey olmasın. */
  function toggle(key: string, revert: () => void) {
    setUnlocked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        revert();
      } else {
        next.add(key);
      }
      return next;
    });
  }

  const encoded = encodePaymentStatus({
    status: status || null,
    balance: readAmount(amount),
    docDate: docDate || null,
  });

  // Ödeme üç girdiye bölünmüş ama ERP'de TEK alan: üçünden herhangi biri
  // açık ve sonuç metni değiştiyse alan gider.
  const paymentKeys = ["pay.status", "pay.amount", "pay.date"];
  const paymentTouched = paymentKeys.some(isOpen) && encoded !== currentPayment.trim();

  const patch: Record<string, unknown> = {};
  if (paymentTouched) patch.mserp_trypaymentstatus = encoded;
  if (isOpen("opStatus") && opStatus !== currentOpStatus) patch.mserp_tryshipmentstatus = opStatus;
  if (isOpen("note") && note !== currentNote) patch.mserp_trydescription = note;
  for (const m of MILESTONES) {
    if (isOpen(m.field) && dates[m.field] !== datePart(raw[m.field])) {
      patch[m.field] = withErpDay(raw[m.field], dates[m.field]);
    }
  }
  const changedCount = Object.keys(patch).length;

  async function save() {
    if (changedCount === 0) return;
    /* İKİNCİ SAVUNMA HATTI. Yetkisiz kullanıcı buraya normal yolla
       gelemez — menü öğesi çizilmiyor, diyalog açılmıyor (ProjectList) —
       ama bu fonksiyon ERP'ye PATCH atan tek yerdir ve tek yerde duran bir
       kapının bir kez de burada sorulması bedava. Yetki, diyalog AÇIKKEN de
       değişebilir (ikinci sekmede oturum değişimi, politika güncellemesi).
       Sessizce dönmüyor: kullanıcı Kaydet'e bastı, bir cevap hak ediyor. */
    if (!canEdit) {
      showResultToast({
        state: "error",
        title: t("access.vessels.edit.title"),
        detail: t("access.vessels.edit.body"),
      });
      return;
    }
    setSaving(true);
    try {
      await patchRecord(SHIP_RELATION_SET, rowId, patch);
      patchCachedRow(SHIP_RELATION_SET, SHIP_ID_FIELD, rowId, patch);
      showResultToast({
        state: "success",
        title: t("proj.edit.saved"),
        detail: t("proj.edit.savedBody", { no: project.projectNo, count: changedCount }),
      });
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // F&O'nun cümlesi OLDUĞU GİBİ gösterilir — teşhis için tek kaynak o.
      showResultToast({ state: "error", title: t("proj.edit.saveFailed"), detail: msg });
      console.error("[project-edit] patch failed", err);
    } finally {
      setSaving(false);
    }
  }

  const opOptions =
    !currentOpStatus || OPERATION_STATUSES.includes(currentOpStatus)
      ? OPERATION_STATUSES
      : [currentOpStatus, ...OPERATION_STATUSES];

  return (
    <>
      <DialogHeader className="">
        <DialogTitle className="sr-only">{t("proj.edit.title")}</DialogTitle>
        <DialogDescription className="sr-only">{project.projectNo}</DialogDescription>
        {/* Başlık: kod bir rozet, ad ana satır, gemi altta. Öncekinde üçü tek
            gri satırda birleşiyordu ve hangi projede olduğun okunmuyordu. */}
        <div className="flex items-start gap-2.5 pr-6">
          <span className="mt-0.5 shrink-0 rounded-md bg-brand/12 px-1.5 py-1 text-[0.625rem] font-bold tracking-tight text-brand-deep">
            {project.projectNo}
          </span>
          <div className="min-w-0">
            {/* KIRPILMIYOR. Proje adları uzun ve anlam sonda oluyor
                ("… // MV MANASSA MIRA M"); üç noktayla kesmek hangi projede
                olduğunu gizliyordu. Sarar, en fazla üç satır. */}
            <div className="text-[0.875rem] font-semibold leading-snug [overflow-wrap:anywhere] line-clamp-3">
              {project.projectName}
            </div>
            {project.vesselPlan?.vesselName && (
              <div className="mt-0.5 text-[0.71875rem] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
                ⚓ {project.vesselPlan.vesselName}
              </div>
            )}
          </div>
        </div>
      </DialogHeader>

      {/* Gövde KENDİ İÇİNDE kayar; diyalogun tamamı değil. Aksi hâlde
          zaman çizelgesine indiğinde kapatma çarpısı yukarıda kalıyor ve
          formu kapatmanın görünür bir yolu kalmıyordu. */}
      {/* Telefonda ekranın kalanı, masaüstünde 60vh. Sabit 60vh telefonda
          formu gereksiz yere kısıtlıyordu: üç bölüm ve dokuz tarih satırı
          var, elde ekran varken küçük bir pencereden bakmanın anlamı yok.
          Başlık ve alttaki düğmeler sabit kalır. */}
      <div className="max-h-[calc(100dvh-13rem)] space-y-3 overflow-y-auto overscroll-contain pr-0.5 sm:max-h-[min(60vh,32rem)]">
        <Section icon={Coins02Icon} title={t("proj.edit.paymentSection")}>
          <EditRow
            label={t("proj.edit.status")}
            unlocked={isOpen("pay.status")}
            dirty={isOpen("pay.status") && (status || "") !== (initial.status ?? "")}
            onToggle={() => toggle("pay.status", () => setStatus(initial.status ?? ""))}
            display={status || ""}
            t={t}
          >
            <Select value={status} onValueChange={(v: string) => setStatus(v as PaymentStatusCode)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("proj.edit.statusPlaceholder")} />
              </SelectTrigger>
              <SelectContent className="">
                <SelectItem className="" value="Pending">{t("proj.edit.statusPending")}</SelectItem>
                <SelectItem className="" value="Completed">{t("proj.edit.statusCompleted")}</SelectItem>
              </SelectContent>
            </Select>
          </EditRow>

          <EditRow
            label={t("proj.edit.balance")}
            unlocked={isOpen("pay.amount")}
            dirty={isOpen("pay.amount") && readAmount(amount) !== initial.balance}
            onToggle={() =>
              toggle("pay.amount", () => setAmount(initial.balance != null ? String(initial.balance) : ""))
            }
            display={formatDocAmount(readAmount(amount))}
            t={t}
          >
            <span className="flex items-center gap-1.5 rounded-lg border border-input bg-background px-2 py-1 focus-within:ring-2 focus-within:ring-brand/30">
              <span className="shrink-0 text-[0.78125rem] font-semibold text-muted-foreground">$</span>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="numeric"
                placeholder="0"
                className="min-w-0 flex-1 bg-transparent text-[0.78125rem] tabular-nums outline-none"
              />
            </span>
          </EditRow>

          <EditRow
            label={t("proj.edit.docDate")}
            unlocked={isOpen("pay.date")}
            dirty={isOpen("pay.date") && docDate !== (initial.docDate ?? "")}
            onToggle={() => toggle("pay.date", () => setDocDate(initial.docDate ?? ""))}
            display={formatDocDate(docDate)}
            t={t}
          >
            <DateField value={docDate} onChange={setDocDate} />
          </EditRow>

          {/* ERP'ye giden TEK metin gizlenmez — ödeme üç girdiye bölünmüş olsa
              da orada tek alan olduğunu kullanıcı burada görür. */}
          <div className="flex items-baseline gap-2 bg-foreground/[0.03] px-3 py-2">
            <span className="shrink-0 text-[0.59375rem] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("proj.edit.preview")}
            </span>
            <span className="min-w-0 flex-1 break-all text-[0.71875rem] font-semibold tabular-nums text-foreground">
              {encoded || "—"}
            </span>
          </div>
        </Section>

        <Section icon={CompassIcon} title={t("proj.edit.voyageSection")}>
          <EditRow
            label={t("proj.edit.operationStatus")}
            unlocked={isOpen("opStatus")}
            dirty={isOpen("opStatus") && opStatus !== currentOpStatus}
            onToggle={() => toggle("opStatus", () => setOpStatus(currentOpStatus))}
            display={opStatus}
            t={t}
          >
            <Select value={opStatus} onValueChange={(v: string) => setOpStatus(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("proj.edit.statusPlaceholder")} />
              </SelectTrigger>
              <SelectContent className="">
                {opOptions.map((o) => (
                  <SelectItem className="" key={o} value={o}>
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </EditRow>

          <EditRow
            label={t("proj.edit.importantNote")}
            unlocked={isOpen("note")}
            dirty={isOpen("note") && note !== currentNote}
            onToggle={() => toggle("note", () => setNote(currentNote))}
            display={note}
            t={t}
          >
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="w-full resize-y rounded-lg border border-input bg-background px-2 py-1 text-[0.78125rem] leading-relaxed outline-none focus:ring-2 focus:ring-brand/30"
            />
          </EditRow>
        </Section>

        {/* Zaman çizelgesi TEK sütun. İki sütunda dokuz tarih, dar diyalogda
            etiketleri kırıyor ve alanlar birbirine giriyordu; satır düzeninde
            kod solda rozet, ad ortada, değer ve kalem sağda — hepsi hizalı. */}
        <Section icon={Calendar03Icon} title={t("proj.edit.timelineSection")}>
          {MILESTONES.map((m) => (
            <EditRow
              key={m.field}
              chip={m.chip}
              label={t(`proj.map.ms.${m.key}.title`)}
              unlocked={isOpen(m.field)}
              dirty={isOpen(m.field) && dates[m.field] !== datePart(raw[m.field])}
              onToggle={() =>
                toggle(m.field, () =>
                  setDates((d) => ({ ...d, [m.field]: datePart(raw[m.field]) }))
                )
              }
              display={formatDocDate(dates[m.field])}
              t={t}
            >
              <DateField
                value={dates[m.field] ?? ""}
                onChange={(v) => setDates((d) => ({ ...d, [m.field]: v }))}
              />
            </EditRow>
          ))}
        </Section>
      </div>

      <DialogFooter className="">
        <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
          {t("proj.edit.cancel")}
        </Button>
        <Button onClick={save} disabled={saving || changedCount === 0} className={cn("min-w-28", saving && "opacity-70")}>
          {saving
            ? t("proj.edit.saving")
            : changedCount > 0
              ? t("proj.edit.saveCount", { count: changedCount })
              : t("proj.edit.save")}
        </Button>
      </DialogFooter>
    </>
  );
}

export function ProjectEditDialog({ project, open, onOpenChange }: Props) {
  const { t } = useLocale();
  const rowId = project?.vesselPlan?.rowId ?? null;

  const raw = React.useMemo(() => {
    if (!open || !rowId) return null;
    const cache = readCache<Record<string, unknown>>(SHIP_RELATION_SET);
    return cache?.value?.find((r) => String(r[SHIP_ID_FIELD]) === rowId) ?? null;
  }, [open, rowId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        {project && rowId && raw ? (
          <EditForm
            key={`${rowId}::${String(raw.mserp_trypaymentstatus ?? "")}`}
            project={project}
            rowId={rowId}
            raw={raw}
            onOpenChange={onOpenChange}
          />
        ) : (
          <>
            <DialogHeader className="">
              <DialogTitle className="text-[0.9375rem]">{t("proj.edit.title")}</DialogTitle>
              <DialogDescription className="text-[0.75rem]">
                {project ? `${project.projectNo} · ${project.projectName}` : ""}
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-start gap-2 rounded-lg bg-foreground/[0.04] px-3 py-2.5">
              <HugeiconsIcon icon={Alert02Icon} className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
              <p className="text-[0.75rem] leading-relaxed text-muted-foreground">{t("proj.edit.noShipRow")}</p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
