import * as React from "react";
import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import type { Insight } from "./model";
import { Chevron, Icon } from "./parts";
import { useEoLocale as useLocale } from "./strings";
import { useVoyageHref } from "./voyageLink";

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
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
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
  tone?: "pos" | "neg" | "accent";
  sub?: string;
}

const TONE = { pos: "eo-pos", neg: "eo-neg", accent: "eo-accent" } as const;

export function Kpis({ items }: { items: Kpi[] }) {
  return (
    <dl className="eo-kpis" style={{ ["--n" as string]: items.length }}>
      {items.map((k) => (
        <div key={k.label}>
          <dt>{k.label}</dt>
          <dd className={k.tone ? TONE[k.tone] : undefined} title={k.value}>
            {
}
            <span className="v">{k.value}</span>
            {k.sub && <small>{k.sub}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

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
  const voyageHref = useVoyageHref();
  return (
    <Link to={voyageHref(projectNo)} className="eo-rowlink eo-prj">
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

export const Note = ({ children }: { children: React.ReactNode }) => <p className="eo-note" style={{ marginTop: 0 }}>{children}</p>;
