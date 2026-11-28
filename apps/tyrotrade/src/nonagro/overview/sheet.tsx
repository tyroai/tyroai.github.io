import * as React from "react";
import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { vesselRoute } from "@/freight/routes";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import type { Insight } from "./model";
import { Chevron, Icon } from "./parts";
import { useEoLocale as useLocale } from "./strings";

/**
 * tyroEnergy Overview'daki HER sağ çekmecenin iskeleti ve parçaları. Dönem, ay ve grafik ayrıntısı
 * aynı sırayı izler: başlık (ad, alt satır, sağda eylemler) · isteğe bağlı araç çubuğu · özet paneli ·
 * bölümler. Yeni bir çekmece de buradan kurulur; kendi başlığını ya da özet kutusunu çizmez.
 */
export function EoSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  actions,
  toolbar,
  size = "md",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  /** Başlığın sağındaki hap düğmeler (kapatma çarpısının solunda). */
  actions?: React.ReactNode;
  /** Başlığın altında sabit duran satır (arama, sıralama). */
  toolbar?: React.ReactNode;
  /** md: liste · lg: geniş liste · xl: çok kolonlu tablo. */
  size?: "md" | "lg" | "xl";
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="eo-sheet eo-scope" data-size={size} aria-describedby={subtitle ? undefined : ""}>
        <header className="eo-sheet-head">
          <div className="eo-sp">
            <SheetTitle>{title}</SheetTitle>
            {subtitle && <SheetDescription>{subtitle}</SheetDescription>}
          </div>
          {actions}
        </header>
        {toolbar && <div className="eo-sheet-bar">{toolbar}</div>}
        <div className="eo-sheet-body">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export interface Kpi {
  label: string;
  value: string;
  /** İşaret taşıyan rakamda artı yeşil, eksi kırmızı; sayfanın ana rakamı (gerçekleşen) vurgu rengi. */
  tone?: "pos" | "neg" | "accent";
  /** Rakamın yanındaki küçük not (marj, oran). */
  sub?: string;
}

const TONE = { pos: "eo-pos", neg: "eo-neg", accent: "eo-accent" } as const;

/** Özet şeridi: çerçevesiz; alanlar arasında kısa, ince ayraç. Pencere ve çekmecede aynı. */
export function Kpis({ items }: { items: Kpi[] }) {
  return (
    <dl className="eo-kpis" style={{ ["--n" as string]: items.length }}>
      {items.map((k) => (
        <div key={k.label}>
          <dt>{k.label}</dt>
          <dd className={k.tone ? TONE[k.tone] : undefined} title={k.value}>
            {k.value}
            {k.sub && <small>{k.sub}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** TYRO notu: dökümün başında, o ekrandaki rakamlardan üretilen bulgu. Pencerede ve çekmecede aynı. */
export function TyroNote({ insights }: { insights: (Insight | null | undefined)[] }) {
  const { t } = useLocale();
  const list = insights.filter((x): x is Insight => !!x);
  if (list.length === 0) return null;
  return (
    <div className="eo-say">
      <Icon icon={SparklesIcon} tone="ai" size={13} />
      <div>
        {list.map((x) => (
          <p key={x.id}>
            <b>{t(x.title.key, x.title.vars)}.</b> {x.body.map((b) => t(b.key, b.vars)).join(" ")}
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Bölüm: başlık, adet ve sağda toplam; altında içerik. `tone` başlığın önündeki işareti seçer ve
 * sayfadaki efsaneyle aynıdır: plan (bütçe, tahmin) taralı nötr, gerçekleşen vurgu rengi.
 */
export function Section({
  title,
  count,
  aside,
  tone,
  children,
}: {
  title: string;
  count?: number;
  aside?: React.ReactNode;
  tone?: "plan" | "real";
  children: React.ReactNode;
}) {
  return (
    <section className="eo-sec">
      <div className="eo-sec-head">
        {tone && <i className="eo-dot" data-k={tone === "real" ? "re" : "fc"} aria-hidden="true" />}
        <h3>{title}</h3>
        {count != null && <span className="eo-chip" data-tone="plain">{count}</span>}
        <span className="eo-sp" />
        {aside && <span className="eo-amt">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** Proje satırı: kod ve segment, ad, alt bilgi; sağda tutar. Sefer Takibi'ne açılır. */
export function ProjectRow({
  projectNo,
  segment,
  name,
  vessel,
  meta,
  amount,
  tone,
  sub,
}: {
  projectNo: string;
  segment?: string | null;
  name: string;
  vessel?: string | null;
  meta?: string;
  amount: string;
  tone?: "pos" | "neg";
  sub?: string;
}) {
  return (
    <Link to={vesselRoute(projectNo)} state={{ focusProjectNo: projectNo }} className="eo-rowlink eo-prj">
      <div className="eo-sp">
        <span className="eo-sm eo-tags">
          {projectNo}
          {segment && <span className="eo-tag">{segment}</span>}
          {vessel}
        </span>
        <b>{name}</b>
        {meta && <span className="eo-sm">{meta}</span>}
      </div>
      <div className="eo-amt">
        <span className={tone === "pos" ? "eo-pos" : tone === "neg" ? "eo-neg" : undefined}>{amount}</span>
        {sub && <span className="eo-sm">{sub}</span>}
      </div>
      <Chevron />
    </Link>
  );
}

/** Boş, bekleyen ya da hatalı durumun tek satırlık notu. */
export const Note = ({ children }: { children: React.ReactNode }) => <p className="eo-note" style={{ marginTop: 0 }}>{children}</p>;
