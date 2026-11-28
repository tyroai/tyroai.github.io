import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { askLayerGuardProps, DetailRowMenuHost, useDetailRowMenu } from "@/freight/components/details/DetailRowMenu";
import { OverlayHostProvider } from "@/freight/lib/overlayHost";
import { useEvoLocale } from "../strings";

export type RowMenu = ReturnType<typeof useDetailRowMenu>;

export interface SheetKpi {
  label: string;
  value: string;
  sub?: string;
  tone?: "pos" | "neg" | "accent";
}

/**
 * Sefer dosyasından açılan dökümlerin iskeleti: başlık (işaret, ad, alt satır, kapatma) · özet
 * şeridi · not · gövde. Kaydırma gövdededir; başlık ve özet yerinde kalır. Kayıt satırlarının sağ tık
 * menüsü (TYRO'ya sor · kopyala · fatura görseli) Sefer Takibi'ndekiyle aynı kanca.
 */
export function EvoSheet({
  open,
  onOpenChange,
  icon,
  title,
  subtitle,
  kpis,
  note,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: React.ComponentProps<typeof HugeiconsIcon>["icon"];
  title: string;
  subtitle: string;
  kpis: SheetKpi[];
  note?: React.ReactNode;
  children: (menu: RowMenu) => React.ReactNode;
}) {
  const { t } = useEvoLocale();
  const menu = useDetailRowMenu();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="evo-sheet evo-xsheet" showCloseButton={false} onClick={(e) => e.stopPropagation()} {...askLayerGuardProps}>
        <OverlayHostProvider>
          <header className="evo-xs-head">
            <span className="evo-xs-ic" aria-hidden="true">
              <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} />
            </span>
            <div className="evo-xs-id">
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{subtitle}</SheetDescription>
            </div>
            <SheetClose asChild>
              <button type="button" className="evo-btn" data-icon="" aria-label={t("evo.close")} title={t("evo.close")}>
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
              </button>
            </SheetClose>
          </header>
          <dl className="evo-xs-kpis" style={{ ["--n" as string]: kpis.length }}>
            {kpis.map((k) => (
              <div key={k.label}>
                <dt>{k.label}</dt>
                <dd className={`num ${k.tone ? `evo-${k.tone}` : ""}`} title={k.value}>
                  {k.value}
                  {k.sub && <small>{k.sub}</small>}
                </dd>
              </div>
            ))}
          </dl>
          {note && <p className="evo-xs-note">{note}</p>}
          <div className="evo-xs-body">{children(menu)}</div>
          <DetailRowMenuHost menu={menu.menu} setMenu={menu.setMenu} ask={menu.ask} setAsk={menu.setAsk} onSent={() => onOpenChange(false)} />
        </OverlayHostProvider>
      </SheetContent>
    </Sheet>
  );
}

/** Tahmini ile gerçekleşenin aynı ölçekte iki ince çubuğu (plan taralı nötr, gerçekleşen vurgu). */
export function DualBar({ est, real, max, over }: { est: number; real: number; max: number; over?: boolean }) {
  const w = (v: number) => `${Math.max(0, Math.min(100, (Math.abs(v) / (max || 1)) * 100))}%`;
  return (
    <span className="evo-dbar" data-dual="" aria-hidden="true">
      <i data-k="est" style={{ width: w(est) }} />
      <i data-k="real" data-over={over || undefined} style={{ width: w(real) }} />
    </span>
  );
}

/** Kalemin kendi tarafının en büyüğüne göre payı: tek ince çubuk (plan taralı, gerçekleşen vurgu). */
export function ShareBar({ k, value, max }: { k: "est" | "real"; value: number; max: number }) {
  return (
    <span className="evo-dbar" aria-hidden="true">
      <i data-k={k} style={{ width: `${Math.max(2, Math.min(100, (Math.abs(value) / (max || 1)) * 100))}%` }} />
    </span>
  );
}

/**
 * Bölüm başlığı: işaret (efsanedeki gibi), ad, adet ve sağda toplam; altında kolon adları. Kolonlar
 * satırlarla aynı ızgarada, tutarlar alt alta hizalı.
 */
export function SecHead({ k, title, n, total, cols }: { k: "est" | "real"; title: string; n: number; total: string; cols: string[] }) {
  return (
    <>
      <div className="evo-xs-sec">
        <i data-k={k} aria-hidden="true" />
        <h3>{title}</h3>
        <span className="num">{n}</span>
        <b className="num">{total}</b>
      </div>
      <div className="evo-xs-cols" aria-hidden="true" style={{ ["--c" as string]: cols.length - 1 }}>
        {cols.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
    </>
  );
}

/**
 * Açılır satır: başlıkta ad, alt satır, çift çubuk ve sağda tutarlar; basınca altında kayıtlar.
 * Kayıt yoksa satır açılmaz (ok çizilmez).
 */
export function FoldRow({
  name,
  tag,
  sub,
  bar,
  cells,
  children,
}: {
  name: string;
  tag?: string;
  sub?: string;
  bar?: React.ReactNode;
  cells: { value: string; tone?: "pos" | "neg" | "mut" }[];
  children?: React.ReactNode;
}) {
  const { t } = useEvoLocale();
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  const can = !!children;
  const head = (
    <>
      <span className="nm">
        <b title={name}>{name}</b>
        {(sub || tag || bar) && (
          <span className="meta">
            {sub && <small title={sub}>{sub}</small>}
            {tag && <em>{tag}</em>}
            {bar}
          </span>
        )}
      </span>
      {cells.map((c, i) => (
        <span key={i} className={`num c ${c.tone ? `evo-${c.tone}` : ""}`}>
          {c.value}
        </span>
      ))}
      <HugeiconsIcon className="chev" icon={ArrowDown01Icon} size={15} strokeWidth={2} aria-hidden="true" />
    </>
  );
  return (
    <div className="evo-fold" data-open={open || undefined} data-can={can || undefined} style={{ ["--c" as string]: cells.length }}>
      {can ? (
        <button type="button" className="evo-fold-head" aria-expanded={open} aria-controls={id} title={t("evo.xs.expand")} onClick={() => setOpen((o) => !o)}>
          {head}
        </button>
      ) : (
        <div className="evo-fold-head">{head}</div>
      )}
      {can && open && (
        <div id={id} className="evo-fold-body">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Kayıt satırı (fiş, fatura, tahmini satır), açılan kalemin içinde girintili. Kimliği olan kayıtta
 * üst satır kimlik ve ölçü (tarih, döviz), alt satır açıklama; kimliksizde üstte ad, altta ölçü.
 * Tutar kalemin Tutar kolonunun tam altında durur (aynı ızgara).
 */
export function RecLine({
  ident,
  name,
  sub,
  value,
  tone,
  onMenu,
}: {
  ident?: string;
  name?: string;
  sub?: string;
  value: string;
  tone?: "pos" | "neg";
  onMenu?: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="evo-rec" onContextMenu={onMenu} data-menu={onMenu ? "" : undefined}>
      <span className="t">
        {ident ? (
          <>
            <span className="l1">
              <em>{ident}</em>
              {sub && <small>{sub}</small>}
            </span>
            {name && <b>{name}</b>}
          </>
        ) : (
          <>
            {name && <b>{name}</b>}
            {sub && <small>{sub}</small>}
          </>
        )}
      </span>
      <span className={`num v ${tone ? `evo-${tone}` : ""}`}>{value}</span>
    </div>
  );
}
