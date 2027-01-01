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

// Yüzen sohbet çubuğu (üç düzende aynı parça); soru kutusu kart olarak çizilmez.
const BoardCommand = lazy(() => import("./shelf/BoardCommand"))
const notAsk = (x) => x.id !== "ask"

const toLayout = (slots) => slots.map(([id, zone, wide]) => ({ id, zone, wide: Boolean(wide) }))

/**
 * Sahnelerin panoları (Sahneler düzeni): Anasayfa'nın bölgeleri ve kuralları, kendi kaydı ve
 * varsayılanıyla. "Gün içi" Anasayfa'nın kendi kaydıdır (kişinin bugünkü düzeni aynen). Nesneler
 * modülde bir kez kurulur: `useWidgetLayout` panoyu kimliğinden tanır.
 */
/** Sahnenin varsayılan kartları: kişinin kurduğu sahne, kurulduğu hazır sahneninkilerle başlar. */
function sceneDefaults(id, from = BASE_SCENE) {
  const slots = id === BASE_SCENE ? null : (SCENE_SLOTS[id] ?? SCENE_SLOTS[from])
  return slots ? toLayout(slots) : BOARDS.home.defaults
}

/** Sahneler'deki sahnenin kartları: kişinin kaydı, yoksa varsayılanı. */
function sceneItems(id, from) {
  try {
    const raw = JSON.parse(localStorage.getItem(sceneKey(id)) ?? "null")
    if (Array.isArray(raw?.items) && raw.items.length) return raw.items
  } catch {
    // Bozuk kayıt: varsayılan kartlar.
  }
  return sceneDefaults(id, from)
}

/**
 * Kadran'daki sahnenin varsayılanı: Mesai'nin kendi düzeni (`MESAI`); öteki sahnelerde Sahneler'deki
 * aynı sahnenin ilk ekrana sığan kartları.
 */
const kadranDefaults = (id, from) =>
  toLayout(id === BASE_SCENE ? MESAI : fitKadran(sceneItems(id, from)))

const sceneBoards = new Map()
/**
 * Sahnenin panosu (bir kez kurulur). `bar`: düzenleme çubuğunun adı, sahnelerin tembel sözlüğünden.
 * `kadran`: Kadran düzeninde sahnenin kendi kaydı ve varsayılanı (`kadran/lib/kadranSlots`).
 */
function sceneBoard(id, from, bar, kadran = false) {
  const key = kadran ? kadranKey(id) : sceneKey(id)
  let board = sceneBoards.get(key)
  if (!board) {
    board = {
      ...BOARDS.home,
      key,
      defaults: kadran ? kadranDefaults(id, from) : sceneDefaults(id, from),
      labels: { bar },
      // Kadran'da kartın boyu Küçük · Orta · Büyük (Apple widget boyları).
      sizes: kadran,
    }
    sceneBoards.set(key, board)
  }
  return board
}

/** Bir sahnenin kartları (kayıtlı düzen, yoksa varsayılan) — panelde "X sahnesinde açık" notu için. */
function membersOf(id, from, kadran) {
  let items = kadran ? kadranDefaults(id, from) : sceneDefaults(id, from)
  try {
    const raw = JSON.parse(localStorage.getItem(kadran ? kadranKey(id) : sceneKey(id)) ?? "null")
    if (Array.isArray(raw?.items)) items = raw.items
  } catch {
    // Bozuk kayıt: varsayılan kartlar.
  }
  return items.flatMap((x) => (Array.isArray(x?.stack) ? x.stack : [x?.id])).filter(Boolean)
}

/**
 * Anasayfa'nın düzenlenebilir hâli (kitle `HOME_EDIT`, `lib/widgetsPolicy.js`): bugünkü
 * kartlar widget olarak (`HOME_LAYOUT`), Pano'yla aynı düzenleme — sağ alttaki cam düğme
 * ("Anasayfayı düzenle", `HomeEditFab`), sürükle, yığın, görünüm, önizlemeli katalog. "Diğer widget'lar"
 * YOK: eklenen her şey ana bölüme, asistan ayracının üstüne. Veriler sayfanın (`env`);
 * To Do panosu yalnız burada istenir (öneri ve To-Do özeti widget'ları için) — eski sabit
 * Anasayfa onu hiç çağırmaz.
 *
 * Sayfa düzeni (Profil › Görünüm): **Sahneler** (varsayılan) — sahnenin kendi kaydı
 * (`scene`, kişinin kurduğu sahnede `sceneFrom`; düzenleme çubuğunun adı `sceneBar`), tek ızgara (`hs-scn`, `scenes/scenes.css`) ve
 * yanında sahne paneli: `panel(parçalar)` panonun kartlarını ve ekleme/kaldırmayı alır
 * (`scenes/HomeScenes`); `panelSide` açıkken pano ile panel yan yana durur.
 */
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
  // Sahne verilmişse o sahnenin panosu (kendi kaydı); yoksa Anasayfa'nın kendisi.
  const boardDef = scene ? sceneBoard(scene, sceneFrom, sceneBar, kadran) : BOARDS.home
  const realBoard = useTodoBoard()
  // DEV: `?data=worst` en kötü veri (src/dev/worstCase); üretimde ölü kod.
  const worst = import.meta.env.DEV ? worstBoard() : null
  const board = worst ? { ...realBoard, ...worst, updateTask: worstUpdateTask } : realBoard
  const all = useAvailableWidgets(env.ctx.pageAccess)
  // Kadran kartı yalnız Kadran düzeninin panosunda (katalogda da).
  const available = useMemo(() => {
    if (kadran) return all
    const out = new Set(all)
    for (const id of out) if (CATALOG[id]?.kadran) out.delete(id)
    return out
  }, [all, kadran])
  const own = useWidgetLayout(available, boardDef)
  // Kadran'da her kart beyaz cam: kişinin görünüm seçimi (Renkli, Koyu…) kayıtta kalır, burada
  // çizilmez — Sahneler'e dönünce geri gelir.
  const layout = useMemo(
    () =>
      kadran
        ? {
            ...own,
            lookOf: (id) => (looksOf(id).includes("standard") ? "standard" : own.lookOf(id)),
            // Görünüm seçimi Kadran'da etkisiz (hepsi beyaz cam): menüde ve şeritte gösterilmez.
            fixedLook: true,
          }
        : own,
    [kadran, own],
  )
  const render = renderWidgetFor({ ...env, ctx: { ...env.ctx, board } })
  const editing = useBoardEditing()
  const nameOf = (id) => t(CATALOG[id].title)
  const zoneOf = (id) => CATALOG[id]?.zone ?? null
  // Öteki sahnelerin kartları: panel açılabilecekken okunur (kayıtlar küçük).
  const others = useMemo(
    () =>
      panel && scene
        ? (scenes ?? [])
            .filter((s) => s.id !== scene)
            .map((s) => ({ id: s.id, ids: membersOf(s.id, s.from, kadran) }))
        : [],
    [panel, scene, scenes, kadran],
  )
  // Sade Anasayfa (iş saati dışı): yalnız brifing ve "Tamamını göster".
  if (calm) return <CalmBoard render={render} onReveal={calm.onReveal} />
  return (
    <WidgetEditor layout={layout} render={render}>
      <div className={kadran ? "hs-scn hs-kdr" : scene ? "hs-scn" : "hs-home"}>
        <BoardEditBar />
        <div className="hs-split" data-shelf={panelSide ? "" : undefined}>
          <div className="hs-col">
            {/* Zemin (düzenleme çubuğu): arkada paletin yumuşak ışıkları — cam kart onunla belirginleşir. */}
            <div
              className={
                scene ? "hs-board relative isolate @container/myspace" : "relative isolate"
              }
            >
              {layout.ambient && <div aria-hidden="true" className="board-ambient" />}
              <MainWidgets render={render} />
            </div>
            {/* Soru kutusu kartın yerinde: sayfanın altında yüzen sohbet çubuğu. Kadran'da sohbet
                kadran kartının içinde (tek giriş). */}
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
