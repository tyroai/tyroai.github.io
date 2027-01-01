import {
  Ship,
  Truck,
  Building2,
  User,
  FileText,
  Globe2,
  Calendar,
  Leaf,
} from "@/freight/icons";
import { cn } from "@/lib/utils";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { AccentIconBadge, TONE_SEA, TONE_ROAD } from "./AccentIconBadge";
import { formatCurrency, formatDate } from "@/freight/lib/format";
import { decodePaymentStatus, formatDocDate } from "@/freight/lib/paymentStatus";
import { isPaymentPending } from "@/freight/lib/selectors/overview";
import { isSea, type Project } from "@/freight/lib/dataverse/entities";
import { selectHeroImage } from "@/freight/lib/routing/heroImages";
import { selectVesselName } from "@/freight/lib/selectors/project";
import { useLocale } from "@/hooks/useLocale";

interface Props {
  project: Project;
}

const STATUS_HERO_VAR: Record<string, string> = {
  "To Be Nominated": "--status-tbn",
  Nominated: "--status-nominated",
  Commenced: "--status-commenced",
  Completed: "--status-completed",
  Closed: "--status-closed",
  Cancelled: "--status-cancelled",
  Open: "--status-nominated",
  Açık: "--status-nominated",
  Kapalı: "--status-closed",
};

const HERO_STATUS_CLASS = "text-white border shadow-sm";

function heroStatusStyle(status: string): React.CSSProperties {
  const v = STATUS_HERO_VAR[status] ?? "--status-tbn";
  return {
    backgroundColor: `var(${v})`,
    borderColor: `color-mix(in oklab, var(${v}) 55%, white)`,
  };
}

function calloutBlock(v: string): React.CSSProperties {
  return {
    backgroundColor: `color-mix(in oklab, var(${v}) 10%, transparent)`,
    borderColor: `color-mix(in oklab, var(${v}) 24%, transparent)`,
  };
}

function calloutLabel(v: string): React.CSSProperties {
  return { color: `color-mix(in oklab, var(${v}) 72%, var(--foreground))` };
}

export function ProjectOverviewCard({ project }: Props) {
  const { t } = useLocale();
  const sea = isSea(project);
  const Icon = sea ? Ship : Truck;
  const vp = project.vesselPlan;
  const url = selectHeroImage(project);
  const vesselName = selectVesselName(project) ?? "—";
  const paymentCurrency =
    project.lines[0]?.currency ?? project.currency ?? "USD";
  const vesselStatus = vp?.vesselStatus ?? project.status;

  return (
    <GlassPanel tone="default" className="rounded-2xl overflow-hidden">
      <div className="relative h-36 shrink-0">
        <img
          src={url}
          alt={vesselName}
          className="absolute inset-0 size-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

        {
}
        {vp && (
          <span
            className="absolute top-2.5 right-2.5 shrink-0 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-black/35 backdrop-blur-md text-[0.65625rem] font-medium tracking-tight border border-white/25 text-white shadow-sm"
            title={`${vp.voyageType ? `${vp.voyageType} ` : ""}${t("proj.overview.voyage")} ${vp.voyage}`}
          >
            <span className="uppercase tracking-wider text-white/80">
              {vp.voyageType ? `${vp.voyageType} ${t("proj.overview.voyage")}` : t("proj.overview.voyage")}
            </span>
            <span aria-hidden className="text-white/55">
              •
            </span>
            <span className="font-semibold tabular-nums text-white">
              {vp.voyage}
            </span>
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 p-3 flex items-end gap-2.5 text-white">
          {
}
          <AccentIconBadge tone={sea ? TONE_SEA : TONE_ROAD}>
            <Icon className="size-4" strokeWidth={2} />
          </AccentIconBadge>
          <div className="min-w-0 flex-1">
            <div className="text-[0.625rem] uppercase tracking-wider text-white/75">
              {sea ? t("proj.overview.vessel") : t("proj.overview.vehicle")}
            </div>
            <div className="text-base font-semibold leading-tight truncate">
              {vesselName}
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.71875rem] font-semibold tracking-tight",
              HERO_STATUS_CLASS
            )}
            style={{
              ...heroStatusStyle(vesselStatus),
              boxShadow:
                "inset 0 1px 0 0 rgba(255,255,255,0.3), 0 2px 6px -1px rgba(0,0,0,0.25)",
            }}
          >
            {vesselStatus}
          </span>
        </div>
      </div>

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-[0.78125rem] tracking-tight text-foreground/70">
                {project.projectNo}
              </span>
              {project.organic && (
                <span
                  className="inline-flex items-center gap-0.5 text-[0.5625rem] uppercase tracking-wide bg-success/10 px-1.5 py-0.5 rounded"
                  style={calloutLabel("--success")}
                >
                  <Leaf className="size-2.5" />
                  {t("proj.overview.organic")}
                </span>
              )}
            </div>
            <h3 className="text-[0.8125rem] font-semibold leading-snug mt-0.5">
              {project.projectName}
            </h3>
          </div>
        </div>

        {
}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[0.6875rem]">
          <Row icon={<User />} label={t("proj.overview.trader")} value={project.traderNo} />
          <Row
            icon={<Calendar />}
            label={t("proj.overview.projectOperationDate")}
            value={formatProjectDates(project)}
          />
          <Row
            icon={<Building2 />}
            label={t("proj.overview.supplier")}
            value={vp?.supplier ?? "—"}
          />
          <Row
            icon={<Building2 />}
            label={t("proj.overview.buyer")}
            value={vp?.buyer ?? "—"}
          />
          <Row icon={<FileText />} label={t("proj.overview.group")} value={project.projectGroup} />
          <Row
            icon={<Globe2 />}
            label={t("proj.overview.segment")}
            value={project.segment ?? "—"}
          />
        </div>

        <ContractStrip
          companyId={vp?.companyId}
          deliveryTerm={vp?.deliveryTerm ?? project.incoterm}
          paymentTerm={vp?.paymentTerm}
          paymentSchedule={vp?.paymentSchedule}
        />

        {vp?.operationStatus && (
          <div
            className="mt-3 px-3 py-2 rounded-xl border"
            style={calloutBlock("--success")}
          >
            <div
              className="text-[0.5625rem] uppercase tracking-wider mb-0.5"
              style={calloutLabel("--success")}
            >
              {t("proj.overview.operationStatus")}
            </div>
            <div className="text-[0.75rem] text-foreground font-medium leading-snug">
              {vp.operationStatus}
            </div>
          </div>
        )}

        {vp?.description && (
          <div
            className="mt-2 px-3 py-2 rounded-xl border"
            style={calloutBlock("--brand-via")}
          >
            <div className="text-[0.5625rem] uppercase tracking-wider text-brand mb-0.5">
              {t("proj.overview.importantNote")}
            </div>
            <div className="text-[0.75rem] text-foreground leading-snug whitespace-pre-wrap">
              {vp.description}
            </div>
          </div>
        )}

        {vp?.demurrage && <DemurrageNotes notes={vp.demurrage} />}

        {vp?.paymentStatus && (() => {
          const tone = isPaymentPending(vp.paymentStatus)
            ? "--payment-pending"
            : "--pl-neutral";
          return (
            <div
              className="mt-2 px-3 py-2 rounded-xl border"
              style={calloutBlock(tone)}
            >
              {
}
              <PaymentInfoRows
                raw={vp.paymentStatus}
                currency={paymentCurrency}
                tone={tone}
              />
            </div>
          );
        })()}
      </div>
    </GlassPanel>
  );
}


function PaymentInfoRows({
  raw,
  currency,
  tone = "--pl-neutral",
}: {
  raw: string;
  currency: string;
  tone?: string;
}) {
  const { t } = useLocale();
  const info = decodePaymentStatus(raw);
  const structured = info.status != null || info.balance != null || info.docDate != null;

  if (!structured) {
    return (
      <div className="text-[0.75rem] font-medium leading-snug text-foreground">{raw}</div>
    );
  }

  const rows: { label: string; value: string; strong?: boolean }[] = [];
  if (info.status)
    rows.push({ label: t("proj.overview.paymentStatus"), value: info.status });
  if (info.balance != null)
    rows.push({
      label: t("proj.overview.paymentBalance"),
      value: formatCurrency(info.balance, currency, { maximumFractionDigits: 2 }),
      strong: true,
    });
  if (info.docDate)
    rows.push({ label: t("proj.overview.paymentDocDate"), value: formatDocDate(info.docDate) });

  return (
    <div className="space-y-1">
      {rows.map((r, i) => (
        <div
          key={r.label}
          className={cn(
            "flex items-baseline justify-between gap-3",
            i > 0 && "border-t pt-1"
          )}
          style={
            i > 0
              ? { borderColor: `color-mix(in oklab, var(${tone}) 20%, transparent)` }
              : undefined
          }
        >
          <span className="text-[0.5625rem] uppercase tracking-wider" style={calloutLabel(tone)}>
            {r.label}
          </span>
          <span
            className={cn(
              "shrink-0 tabular-nums text-foreground",
              r.strong ? "text-[0.8125rem] font-bold" : "text-[0.75rem] font-medium"
            )}
          >
            {r.value}
          </span>
        </div>
      ))}
      {
}
      {info.legacy && (
        <div className="border-t pt-1 text-[0.65625rem] leading-snug text-muted-foreground"
          style={{ borderColor: `color-mix(in oklab, var(${tone}) 20%, transparent)` }}>
          {raw}
        </div>
      )}
    </div>
  );
}

function ContractStrip({
  companyId,
  deliveryTerm,
  paymentTerm,
  paymentSchedule,
}: {
  companyId?: string | null;
  deliveryTerm?: string | null;
  paymentTerm?: string | null;
  paymentSchedule?: string | null;
}) {
  const { t } = useLocale();
  const items: { label: string; value: string }[] = [];
  if (companyId) items.push({ label: t("proj.overview.company"), value: companyId });
  if (deliveryTerm) items.push({ label: t("proj.overview.delivery"), value: deliveryTerm });
  const paymentParts = [paymentTerm, paymentSchedule].filter(
    (p): p is string => !!p && p.trim().length > 0
  );
  if (paymentParts.length > 0)
    items.push({ label: t("proj.overview.payment"), value: paymentParts.join(" – ") });
  if (items.length === 0) return null;
  return (
    <div className="mt-2 pt-2 border-t border-border/40 flex items-baseline gap-x-2 flex-nowrap whitespace-nowrap overflow-hidden text-[0.625rem]">
      {items.map((it, i) => (
        <span key={it.label} className="inline-flex items-baseline gap-1 min-w-0">
          {i > 0 && (
            <span aria-hidden className="text-foreground/30 mr-1 shrink-0">
              ·
            </span>
          )}
          <span className="uppercase tracking-wider text-muted-foreground text-[0.53125rem] font-medium shrink-0">
            {it.label}
          </span>
          <span className="font-semibold text-foreground tabular-nums truncate">
            {it.value}
          </span>
        </span>
      ))}
    </div>
  );
}

function DemurrageNotes({
  notes,
}: {
  notes: NonNullable<Project["vesselPlan"]>["demurrage"];
}) {
  const { t } = useLocale();
  if (!notes) return null;
  const items: { label: string; value: string }[] = [];
  if (notes.loadingDescription)
    items.push({
      label: t("proj.overview.demurrageLoadingPort"),
      value: notes.loadingDescription,
    });
  if (notes.dischargeDescription)
    items.push({
      label: t("proj.overview.demurrageDischargePort"),
      value: notes.dischargeDescription,
    });
  if (items.length === 0) return null;

  return (
    <div
      className="mt-2 px-3 py-2 rounded-xl border"
      style={calloutBlock("--warning")}
    >
      <div
        className="text-[0.5625rem] uppercase tracking-wider mb-1"
        style={calloutLabel("--warning")}
      >
        {t("proj.overview.demurrageNotes")}
      </div>
      <ul className="space-y-1 text-[0.75rem] leading-snug">
        {items.map((item) => (
          <li key={item.label} className="flex gap-1.5">
            <span
              aria-hidden
              className="mt-1.5 size-1 rounded-full shrink-0"
              style={{
                backgroundColor:
                  "color-mix(in oklab, var(--warning) 70%, transparent)",
              }}
            />
            <span className="min-w-0">
              <span className="font-medium text-foreground">{item.label}:</span>{" "}
              <span className="text-foreground/85 whitespace-pre-wrap">
                {item.value}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1 text-[0.5625rem] uppercase tracking-wider text-muted-foreground">
        <span className="[&>svg]:size-3">{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <div className="text-[0.71875rem] font-medium text-foreground/90 truncate mt-0.5">
        {value}
      </div>
    </div>
  );
}

function formatProjectDates(p: Project): string {
  const proje = p.projectDate ? formatDate(p.projectDate) : "—";
  const operasyon = p.operationPeriod ? formatDate(p.operationPeriod) : "—";
  if (proje === "—" && operasyon === "—") return "—";
  return `${proje} / ${operasyon}`;
}
