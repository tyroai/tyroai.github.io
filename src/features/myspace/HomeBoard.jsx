import { lazy, Suspense, useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useTodoBoard } from "@/hooks/useTodoBoard"
import { useBoardEditing } from "@/lib/boardEdit"
import { worstBoard, worstUpdateTask } from "@/dev/worstCase/calendarEvents"
import { BoardEditBar } from "@/features/widgets/BoardEditBar"
import { MainWidgets } from "@/features/widgets/MainWidgets"
import { EditorSlot, WidgetEditor } from "@/features/widgets/WidgetEditor"
import { BOARDS, CATALOG, looksOf } from "@/features/widgets/layout"
import { renderWidgetFor } from "@/features/widgets/renderWidget"
import { useAvailableWidgets } from "@/features/widgets/useBoardData"
import { useWidgetLayout } from "@/features/widgets/useWidgetLayout"
import { BASE_SCENE, SCENE_SLOTS, sceneKey } from "./lib/scenes"
import { MESAI, fitKadran, kadranKey } from "./kadran/lib/kadranSlots"
import { CalmBoard } from "./kadran/CalmBoard"

const BoardCommand = lazy(() => import("./shelf/BoardCommand"))
const notAsk = (x) => x.id !== "ask"

const toLayout = (slots) => slots.map(([id, zone, wide]) => ({ id, zone, wide: Boolean(wide) }))

function sceneDefaults(id, from = BASE_SCENE) {
  const slots = id === BASE_SCENE ? null : (SCENE_SLOTS[id] ?? SCENE_SLOTS[from])
  return slots ? toLayout(slots) : BOARDS.home.defaults
}

function sceneItems(id, from) {
  try {
    const raw = JSON.parse(localStorage.getItem(sceneKey(id)) ?? "null")
    if (Array.isArray(raw?.items) && raw.items.length) return raw.items
  } catch {
  }
  return sceneDefaults(id, from)
}

const kadranDefaults = (id, from) =>
  toLayout(id === BASE_SCENE ? MESAI : fitKadran(sceneItems(id, from)))

const sceneBoards = new Map()
function sceneBoard(id, from, bar, kadran = false) {
  const key = kadran ? kadranKey(id) : sceneKey(id)
  let board = sceneBoards.get(key)
  if (!board) {
    board = {
      ...BOARDS.home,
      key,
      defaults: kadran ? kadranDefaults(id, from) : sceneDefaults(id, from),
      labels: { bar },
      sizes: kadran,
    }
    sceneBoards.set(key, board)
  }
  return board
}

function membersOf(id, from, kadran) {
  let items = kadran ? kadranDefaults(id, from) : sceneDefaults(id, from)
  try {
    const raw = JSON.parse(localStorage.getItem(kadran ? kadranKey(id) : sceneKey(id)) ?? "null")
    if (Array.isArray(raw?.items)) items = raw.items
  } catch {
  }
  return items.flatMap((x) => (Array.isArray(x?.stack) ? x.stack : [x?.id])).filter(Boolean)
}

export function HomeBoard({
  env,
  scene = null,
  sceneFrom,
  sceneBar,
  scenes,
  panel = null,
  panelSide = false,
  kadran = false,
  calm = null,
}) {
  const { t } = useLocale()
  const boardDef = scene ? sceneBoard(scene, sceneFrom, sceneBar, kadran) : BOARDS.home
  const realBoard = useTodoBoard()
  const worst = import.meta.env.DEV ? worstBoard() : null
  const board = worst ? { ...realBoard, ...worst, updateTask: worstUpdateTask } : realBoard
  const all = useAvailableWidgets(env.ctx.pageAccess)
  const available = useMemo(() => {
    if (kadran) return all
    const out = new Set(all)
    for (const id of out) if (CATALOG[id]?.kadran) out.delete(id)
    return out
  }, [all, kadran])
  const own = useWidgetLayout(available, boardDef)
  const layout = useMemo(
    () =>
      kadran
        ? {
            ...own,
            lookOf: (id) => (looksOf(id).includes("standard") ? "standard" : own.lookOf(id)),
            fixedLook: true,
          }
        : own,
    [kadran, own],
  )
  const render = renderWidgetFor({ ...env, ctx: { ...env.ctx, board } })
  const editing = useBoardEditing()
  const nameOf = (id) => t(CATALOG[id].title)
  const zoneOf = (id) => CATALOG[id]?.zone ?? null
  const others = useMemo(
    () =>
      panel && scene
        ? (scenes ?? [])
            .filter((s) => s.id !== scene)
            .map((s) => ({ id: s.id, ids: membersOf(s.id, s.from, kadran) }))
        : [],
    [panel, scene, scenes, kadran],
  )
  if (calm) return <CalmBoard render={render} onReveal={calm.onReveal} />
  return (
    <WidgetEditor layout={layout} render={render}>
      <div className={kadran ? "hs-scn hs-kdr" : scene ? "hs-scn" : "hs-home"}>
        <BoardEditBar />
        <div className="hs-split" data-shelf={panelSide ? "" : undefined}>
          <div className="hs-col">
            { }
            <div
              className={
                scene ? "hs-board relative isolate @container/myspace" : "relative isolate"
              }
            >
              {layout.ambient && <div aria-hidden="true" className="board-ambient" />}
              <MainWidgets render={render} />
            </div>
            {
}
            <Suspense fallback={null}>
              <BoardCommand
                env={env}
                layout={layout}
                nameOf={nameOf}
                zoneOf={zoneOf}
                editing={editing}
                bind={kadran}
              />
            </Suspense>
          </div>
          {scene && panel && (
            <EditorSlot>
              {(actions) =>
                panel({
                  cards: layout.items
                    .flatMap((x) => (x.stack ?? [x.id]).map((id) => ({ id, slot: x.id })))
                    .filter(notAsk),
                  shape: layout.items.filter(notAsk).map((x) => ({ id: x.id, wide: x.wide })),
                  hidden: layout.hidden.filter((id) => id !== "ask"),
                  others,
                  nameOf,
                  add: (id) => layout.add(id, zoneOf(id) ?? layout.addZone),
                  remove: (slot, id) => layout.remove(slot, id),
                  openCatalog: () => actions.openCatalog(),
                })
              }
            </EditorSlot>
          )}
        </div>
      </div>
    </WidgetEditor>
  )
}
