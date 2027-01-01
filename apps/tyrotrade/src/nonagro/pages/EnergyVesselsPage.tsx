import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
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
import { filtersFromJson, filtersToJson } from "@/nonagro/vessels/listState";
import { menuBusy, NO_MENU, VoyageMenuContext, type MenuAnchor, type MenuState } from "@/nonagro/vessels/menu";
import { useListUrl } from "@/nonagro/vessels/useListUrl";
import { VoyageMenuLayer } from "@/nonagro/vessels/VoyageMenu";
import { usePresentation } from "@/nonagro/vessels/usePresentation";
import { useVesselOps } from "@/nonagro/vessels/useVesselOps";
import { useEvoView } from "@/nonagro/vessels/view";
import { WatchView } from "@/nonagro/vessels/WatchView";
import "@/nonagro/vessels/evo.css";
import "@/nonagro/vessels/evo-dossier.css";
import "@/nonagro/vessels/evo-views.css";
import "@/nonagro/vessels/evo-sheets.css";

function typingIn(target: EventTarget | null): boolean {
  const el = target instanceof Element ? target : null;
  return !!el?.closest("input, textarea, select, [contenteditable], [role='combobox'], [role='listbox'], [role='menu'], [role='dialog']");
}

export function EnergyVesselsPage() {
  const { t } = useEvoLocale();
  const voyageName = useVoyageName();
  const url = useListUrl();
  const ops = useVesselOps((fallback) => filtersFromJson(url.initialFilters, fallback));
  const [view, setView] = useEvoView();
  const { stage, lens, p: picked } = url.params;
  const drawer = url.params.open ? url.params.p : null;
  const [briefOn, setBriefOn] = React.useState(false);
  const [q, setQ] = React.useState(url.params.q);
  const [menu, setMenu] = React.useState<MenuState>(NO_MENU);
  const openMenu = React.useCallback((a: MenuAnchor) => setMenu((s) => ({ ...s, menu: a })), []);
  const root = React.useRef<HTMLDivElement>(null);
  const pres = usePresentation();
  const { ranked, today, voyages } = ops;
  const { set: setUrl, saveFilters } = url;

  React.useEffect(() => {
    const id = setTimeout(() => setUrl({ q }), 300);
    return () => clearTimeout(id);
  }, [q, setUrl]);
  React.useEffect(() => saveFilters(filtersToJson(ops.filters)), [ops.filters, saveFilters]);

  const summary = React.useMemo(() => fleetSummary(ranked, today), [ranked, today]);
  const all = React.useMemo(() => watchList(ranked, stage, lens, today), [ranked, stage, lens, today]);
  const list = React.useMemo(() => (q.trim() ? all.filter((r) => matches(r.v, q)) : all), [all, q]);
  const lensed = React.useMemo(() => watchList(ranked, null, lens, today), [ranked, lens, today]);
  const selected = list.find((r) => r.v.no === picked) ?? list[0] ?? null;
  const drawerVoyage = drawer ? (voyages.find((v) => v.no === drawer) ?? null) : null;
  const setPicked = (no: string) => setUrl({ p: no });
  const setDrawer = (no: string | null) => (no ? url.open(no) : url.close());
  const setStage = (s: Stage | null) => setUrl({ stage: s });

  const onStage = (s: Stage | null) => setUrl({ stage: stage === s ? null : s });
  const onLens = (l: Lens) => setUrl({ lens: lens === l ? null : l });

  const onKey = React.useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "/" && !drawer && !e.metaKey && !e.ctrlKey && !e.altKey && !typingIn(e.target)) {
      const box = root.current?.querySelector<HTMLInputElement>("[data-evo-search] input");
      if (box) {
        e.preventDefault();
        box.focus();
        return;
      }
    }
    if (menuBusy(menu)) return;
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
    <VoyageMenuContext.Provider value={openMenu}>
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
            onClearStage={() => setUrl({ stage: null })}
            onClearLens={() => setUrl({ lens: null })}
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
          { }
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
        <VoyageMenuLayer state={menu} setState={setMenu} projects={ops.scoped} onPick={setPicked} />
      </div>
    </VoyageMenuContext.Provider>
  );
}
