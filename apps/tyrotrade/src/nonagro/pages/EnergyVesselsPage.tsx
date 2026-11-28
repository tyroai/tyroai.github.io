import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useBackToClose } from "@/hooks/useBackToClose";
import { ProjectsEmptyState } from "@/freight/components/projects/ProjectsEmptyState";
import { Dossier } from "@/nonagro/vessels/Dossier";
import { EvoHeader } from "@/nonagro/vessels/Header";
import { MapView } from "@/nonagro/vessels/MapView";
import { matches, watchList, type Lens, type Stage } from "@/nonagro/vessels/model";
import { useVoyageName } from "@/nonagro/vessels/fmt";
import { NoScope } from "@/nonagro/vessels/parts";
import { useEvoLocale } from "@/nonagro/vessels/strings";
import { EvoNote, EvoSummary } from "@/nonagro/vessels/Summary";
import { fleetSummary } from "@/nonagro/vessels/fleet";
import { usePresentation } from "@/nonagro/vessels/usePresentation";
import { useVesselOps } from "@/nonagro/vessels/useVesselOps";
import { useEvoView } from "@/nonagro/vessels/view";
import { WatchView } from "@/nonagro/vessels/WatchView";
import "@/nonagro/vessels/evo.css";
import "@/nonagro/vessels/evo-dossier.css";
import "@/nonagro/vessels/evo-views.css";
import "@/nonagro/vessels/evo-sheets.css";

/** Klavye kısayolu yazı alanında ya da açık bir menüde çalışmaz. */
function typingIn(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : null;
  return !!el?.closest("input, textarea, select, [contenteditable], [role='combobox'], [role='listbox'], [role='menu'], [role='dialog']");
}

/**
 * tyroEnergy Vessel Ops: Sefer Takibi'nin verisi üç görünümle. Gözetleme varsayılan; Harita ve
 * Çalışma alanı sağ üstteki seçiciden, seçim tarayıcıda kalır. Başlık, özet kartı ve TYRO notu
 * üç görünümde aynı yerde durur; aşama süzgeci ve mercek görünümler arasında korunur.
 */
export function EnergyVesselsPage() {
  const { t } = useEvoLocale();
  const voyageName = useVoyageName();
  const ops = useVesselOps();
  const [view, setView] = useEvoView();
  const [stage, setStage] = React.useState<Stage | null>(null);
  const [lens, setLens] = React.useState<Lens | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [drawer, setDrawer] = React.useState<string | null>(null);
  const [briefOn, setBriefOn] = React.useState(false);
  // Arama üç görünümde ortak: görünüm değişince süzgeç kalır.
  const [q, setQ] = React.useState("");
  const root = React.useRef<HTMLDivElement>(null);
  const pres = usePresentation();
  const { ranked, today, voyages } = ops;

  const summary = React.useMemo(() => fleetSummary(ranked, today), [ranked, today]);
  const all = React.useMemo(() => watchList(ranked, stage, lens, today), [ranked, stage, lens, today]);
  const list = React.useMemo(() => (q.trim() ? all.filter((r) => matches(r.v, q)) : all), [all, q]);
  const lensed = React.useMemo(() => watchList(ranked, null, lens, today), [ranked, lens, today]);
  // Seçim listede yoksa (süzgeç değişti) listenin başı seçilir; ayrı bir durum tutulmaz.
  const selected = list.find((r) => r.v.no === picked) ?? list[0] ?? null;
  const drawerVoyage = drawer ? (voyages.find((v) => v.no === drawer) ?? null) : null;
  // Açık sefer dosyasını Geri tuşu kapatır, sayfadan çıkarmaz (telefonda yerel uygulama gibi).
  useBackToClose(!!drawerVoyage, () => setDrawer(null));

  const onStage = (s: Stage | null) => setStage((cur) => (cur === s ? null : s));
  const onLens = (l: Lens) => setLens((cur) => (cur === l ? null : l));

  // Gözetleme klavyesi: ↑ ↓ seferler arasında, Enter dosyayı açar, B brifingi okur.
  const onKey = React.useEffectEvent((e: KeyboardEvent) => {
    // "/" görünen aramaya odaklar (yazı alanında ya da açık dosyada değilse).
    if (e.key === "/" && !drawer && !e.metaKey && !e.ctrlKey && !e.altKey && !typingIn(e.target)) {
      const box = root.current?.querySelector<HTMLInputElement>("[data-evo-search] input");
      if (box) {
        e.preventDefault();
        box.focus();
        return;
      }
    }
    if (view !== "watch" || drawer || e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!list.length) return;
      e.preventDefault();
      const i = Math.max(0, list.findIndex((r) => r.v.no === selected?.v.no));
      const next = list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length];
      setPicked(next.v.no);
      document.querySelector<HTMLElement>(`.evo-wl[data-no="${CSS.escape(next.v.no)}"]`)?.focus({ preventScroll: true });
    } else if (e.key === "Enter" && selected) {
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("button, a") && !el.closest(".evo-wl, .lane")) return;
      e.preventDefault();
      setDrawer(selected.v.no);
    } else if (e.key === "b" || e.key === "B") {
      setBriefOn((on) => !on);
    }
  });
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  if (ops.noScope) {
    return (
      <div className="evo">
        <NoScope />
      </div>
    );
  }
  if (ops.isEmpty) return <ProjectsEmptyState />;

  return (
    <div ref={root} className="evo" data-view={view} data-present={pres.on || undefined}>
      <EvoHeader ops={ops} view={view} onView={setView} root={root} pres={pres} />
      <EvoSummary s={summary} stage={stage} lens={lens} onStage={onStage} onLens={onLens} exposureState={ops.exposureState} />
      <EvoNote ranked={all} today={today} briefOn={briefOn} onBrief={() => setBriefOn((on) => !on)} />
      {view === "watch" && (
        <WatchView
          list={list}
          selected={selected}
          onPick={setPicked}
          onOpen={setDrawer}
          stage={stage}
          lens={lens}
          onClearStage={() => setStage(null)}
          onClearLens={() => setLens(null)}
          today={today}
          q={q}
          onQ={setQ}
          total={all.length}
        />
      )}
      {view === "map" && (
        <MapView
          list={list}
          all={lensed.map((r) => r.v)}
          selected={selected?.v ?? null}
          onPick={setPicked}
          stage={stage}
          onStage={setStage}
          today={today}
          q={q}
          onQ={setQ}
          total={all.length}
        />
      )}
      <Sheet open={!!drawerVoyage} onOpenChange={(open) => !open && setDrawer(null)}>
        {/* Kapatma dosyanın başlık satırında, öteki düğmelerle aynı hizada ve ölçüde. */}
        <SheetContent side="right" className="evo-sheet" showCloseButton={false}>
          {drawerVoyage && (
            <>
              <SheetTitle className="evo-sr">{voyageName(drawerVoyage)}</SheetTitle>
              <SheetDescription className="evo-sr">
                {[drawerVoyage.segment, `${drawerVoyage.from} → ${drawerVoyage.to}`].filter(Boolean).join(" · ")}
              </SheetDescription>
              <div className="evo-sheet-body">
                <Dossier
                  v={drawerVoyage}
                  today={today}
                  headEnd={
                    <SheetClose asChild>
                      <button type="button" className="evo-btn" data-icon="" aria-label={t("evo.close")} title={t("evo.close")}>
                        <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
                      </button>
                    </SheetClose>
                  }
                />
              </div>
            </>
          )}
          {!drawerVoyage && <SheetTitle className="evo-sr">{t("evo.open")}</SheetTitle>}
        </SheetContent>
      </Sheet>
    </div>
  );
}
