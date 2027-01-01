// tyro Stock'u aileye katan yamalar (`scripts/apps.config.mjs › tyrostock`): koyu tema, marka yeşili, ortak sayı
// dili, ⌘K / ⌘B, kişi yüzü. Kaynağın ekranı ve düzeni değişmez. Ne nerede: KONTRAT.md.

// ── Renkleri adlandır ──
// Kaynağın stilinde renkler düz yazılı. Her biri `var(--d-ad, kaynağın rengi)` olur: açık temada ad tanımsızdır,
// kaynağın rengi aynen kalır; koyu temanın değerlerini `styles/family.css` verir. Tanınmayan renk sync'i durdurur.
const POP = /\.ts-pop\b|\.tc-options\b|\.st-pop\b|\.cx-tag|\.mp-pin span/
const FIELD = /\.tc-field|\.ts-search|\.tc-check|\.tc-btn/
const KEEP = /\.tc-tipbox|\.tc-notices|\.ts-skip|\.ts-avatar|\.tc-num|\.tc-switchrow|\.tc-btn\[data-variant="primary"\]|maplibregl|\.ts-scrim/
const one = (...list) => new Map(list.flatMap(([name, ...hex]) => hex.map((h) => [h, name])))

const FILL = one(
  ["hover", "#f4f6f8", "#f5f6f8", "#f6f7f9", "#f7f8fa", "#f1f2f5", "#eeeff2", "#fafafa"],
  ["foot", "#f8f9fb"], ["chip", "#f4f4f5"], ["seg", "#ededf0"], ["track", "#eceef1", "#eef0f3"], ["bad-wash", "#fdf0f0", "#fdf3f3"],
  ["warn-wash", "#fdf6e3"], ["line-3", "#d5d9df"], ["good", "#1f9d6b"], ["bad", "#cf3a3a"], ["sea", "#e3e8ec"], ["glint-1", "#eff1f4"],
)
const INK = one(
  ["ink", "#17191d", "#0a0a0a"], ["ink-2", "#3f3f46", "#3f434b"], ["ink-3", "#565c66", "#6b717c", "#7a808b", "#767c86", "#7d8790", "#8a909b"],
  ["ink-4", "#a1a1aa", "#a1a5ad", "#a7acb5", "#b5b9c1"], ["bad", "#b4232a", "#c62a2f", "#c81e1e"], ["good", "#15803d"], ["neg", "#a13d0c"], ["warn", "#7d5a00", "#6b4700"],
)
const TONE = one(["good", "#15803d"], ["bad", "#c81e1e", "#a81e38"], ["warn", "#a9540c", "#8f4a08"], ["ink-2", "#4b5563"], ["accent", "#3d57c9"])
const EDGE = one(["line-2", "#dcdce0", "#dfe2e7"], ["line-4", "#c3c6cd"], ["thumb", "#aab0ba", "#d0d3d9"], ["rail", "#f1f3f5"], ["ink", "#17191d"])

const LINE = /rgb\((15 20 30|0 0 0|10 10 10) \/ ([\d.]+)\)/g
/** Çizgi: aynı saydamlık, koyuda beyaz */
const line = (v) => v.replace(LINE, (_, c, a) => `rgb(var(--d-line, ${c}) / ${a})`)
const named = (v, table, where) =>
  v.replace(/#[0-9a-f]{3,6}\b/g, (h) => {
    const name = table(h)
    if (name === undefined) throw new Error(`tyrostock: adı olmayan renk ${h} › ${where}`)
    return name ? `var(--d-${name}, ${h})` : h
  })

export function nameColors(css) {
  return css.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
    if (KEEP.test(sel) || /backdrop-filter/.test(body) || /^\s*(?:from|to|\d)/.test(sel)) return all
    const where = sel.trim().slice(0, 60)
    const white = () => (POP.test(sel) ? "pop" : FIELD.test(sel) ? "field" : /segbtn\[aria-pressed/.test(sel) ? "knob" : /sx-drawer/.test(sel) ? "drawer" : "card")
    const fill = (h) => {
      if (h === "#fff") return white()
      const depth = sel.match(/data-depth="(\d)"/)
      if (depth) return `depth-${depth[1]}`
      if (/\.st-note/.test(sel) && h === "#f4f6f8") return "tint"
      return FILL.get(h)
    }
    return `${sel}{${body
      .split(";")
      .map((d) => {
        const m = d.match(/^(\s*)([\w-]+)(\s*:\s*)([\s\S]+)$/)
        if (!m || !/#[0-9a-f]{3}|rgb\(/.test(m[4])) return d
        const [, pre, prop, colon, value] = m
        let v = value
        if (prop === "color") v = named(v, (h) => (h === "#fff" ? (/mp-pin\[aria-pressed/.test(sel) ? "on-ink" : null) : INK.get(h)), where)
        else if (prop.startsWith("background")) v = named(/sx-scrim/.test(sel) ? `var(--d-scrim, ${v})` : line(v), fill, where)
        else if (prop.startsWith("--")) v = named(v, (h) => TONE.get(h), where)
        else if (prop === "box-shadow")
          v = v
            .split(/,(?![^(]*\))/)
            .map((s) => (/^\s*(?:inset|0 0 0) /.test(s) ? named(line(s), (h) => (h === "#fff" ? (/mp-pin/.test(sel) ? "pin" : /ts-swatch/.test(sel) ? "pop" : "card") : EDGE.get(h)), where) : s))
            .join(",")
        else v = named(line(v), (h) => EDGE.get(h), where) // kenar, dış çizgi, kaydırma çubuğu
        return pre + prop + colon + v
      })
      .join(";")}}`
  })
}

/** Renk kodu → değişken adı; listede olmayan renk sync'i durdurur. */
const swap = (file, find, names, form = (name, h) => `var(--${name}, ${h})`) => ({
  file,
  find,
  replace: (all, h) => {
    if (!names[h]) throw new Error(`tyrostock: adı olmayan renk ${h} › ${file}`)
    return all.replace(h, form(names[h], h))
  },
})
/** Yükleme ve giriş sahnesi: çivit ve mor yerine markanın yeşili (iki temada da aynı sahne) */
const SCENE = [
  ["rgb(139 92 246 / 0.42)", "rgb(116 226 191 / 0.26)"], ["rgb(139 92 246 / 0.4)", "rgb(116 226 191 / 0.26)"],
  ["#1b2566, #131a48 58%, #10163c", "#0e4539, #0a2f28 58%, #08221e"], ["#1b2566, #131a48 60%, #10163c", "#0e4539, #0a2f28 60%, #08221e"],
  ["rgb(16 22 60 / 0.75)", "rgb(4 30 25 / 0.7)"], ["rgb(16 22 60 / 0.5)", "rgb(6 32 27 / 0.5)"], ["rgb(12 17 50 / 0.55)", "rgb(4 24 20 / 0.55)"],
  ["#5ff0c0, #8db8ff 52%, #c3a5ff", "#e6fff7, #98ecd1"], ["#8db8ff", "#98ecd1"], ["#9fc0ff", "#98ecd1"], ["#2dd4a0, #3b82f6 55%, #8b5cf6", "#0d8a6a, #35c397 55%, #98ecd1"],
  ["#0a9a77, #2f74ec 48%, #8250ea", "#0d8a6a, #0a6f55"],
]
const scene = (css) => SCENE.reduce((s, [a, b]) => s.replaceAll(a, b), css)

const FORMAT = `const LEAN = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const lean = (x) => LEAN.format(Math.abs(x) < 100 ? x : Math.round(x));
export const fmt = (n) => (n >= 1e12 ? lean(n / 1e12) + ' Tn' : n >= 1e9 ? lean(n / 1e9) + ' Mr' : n >= 1e6 ? lean(n / 1e6) + ' Mn' : n >= 1e3 ? lean(n / 1e3) + ' bin' : String(Math.round(n)));
const KILO = MEASURE.code === 'KG', big = (v) => { const t = v / 1e6; return (Math.abs(t) < 10 ? t.toFixed(1) : t.toFixed(0)).replace('.', ',').replace('-', '−'); };
export const fmtTon = KILO
  ? (n) => { const t = n / 1000; return t >= 1e6 ? lean(t / 1e6) + ' Mn ton' : t >= 1e3 ? lean(t / 1e3) + ' bin ton' : t >= 1 ? Math.round(t) + ' ton' : fN(n) + ' kg'; }
  : (n) => fmt(n) + ' ' + MEASURE.word;
export const shortTon = fmtTon;
export const barTon = KILO ? (n) => (n >= 1e6 ? fmt(n / 1000) : fmtTon(n)) : fmt;
/** Aylık sütunların ölçeği: [panelde yazan birim, sütunun tepesindeki rakam] */
export const columnScale = (max) => (KILO
  ? max >= 1e6 ? ['bin ton', big] : ['ton', (v) => fN(v / 1000)]
  : max >= 2e6 ? ['Mn ' + MEASURE.word, big] : max >= 2e4 ? ['bin ' + MEASURE.word, (v) => fN(v / 1000)] : [MEASURE.word, fN]);
export const shortNum = fmt;
export const pct = (n, d = 1) => '%' + new Intl.NumberFormat('tr-TR', { maximumFractionDigits: d }).format(n);
`

const PHOTO = `<span className="ts-avatar" aria-hidden="true">{initialsOf(user.name)}</span>`
const MENU_THEME = `{item(dark ? 'sun' : 'moon', dark ? 'Aydınlık tema' : 'Koyu tema', () => setTheme(dark ? 'light' : 'dark'))}`

export const FAMILY = [
  // ── Koyu tema ──
  ...["shell", "controls", "screens", "map", "status"].map((f) => ({ file: `src/styles/${f}.css`, find: /[\s\S]+/, replace: nameColors })),
  { file: "src/styles/tokens.css", find: "scrollbar-color: #d0d3d9 transparent", replace: "scrollbar-color: var(--d-thumb, #d0d3d9) transparent" },
  ...["load", "login"].map((f) => ({ file: `src/styles/${f}.css`, find: /[\s\S]+/, replace: scene })),
  { file: "src/main.jsx", find: "import './styles/login.css';", replace: "import './styles/login.css';\nimport './styles/family.css';" },
  // Yaş, risk, tesis türü ve yoğunluk renkleri: yazdırma penceresinde ad tanımsızdır, kâğıda açık tonlar gider.
  swap("src/lib/aging.js", /c: '(#[0-9a-f]{6})'/g, {
    "#0a6e78": "age-0", "#35a596": "age-1", "#93d1bd": "age-2", "#f5bd3a": "age-3", "#ea7f2e": "age-4", "#cf3a3a": "age-5", "#7c1530": "age-6",
    "#16907f": "band-0", "#e3b021": "band-1", "#dd6122": "band-2", "#a81e38": "band-3",
  }),
  swap("src/lib/aging.js", /color: '(#[0-9a-f]{6})'/g, { "#2f62d9": "site-own", "#c2498f": "site-fason", "#7a4fd0": "site-dis", "#3aa0c9": "site-trade" }),
  swap("src/lib/status.js", /\bc: '(#[0-9a-f]{6})'/g, { "#c2571a": "dens-0", "#f0b48a": "dens-1", "#d3d8de": "dens-2", "#8fb8ec": "dens-3", "#1f5fc4": "dens-4" }),
  { file: "src/lib/status.js", find: /(var\(--dens-(\d), #[0-9a-f]{6}\)', ink: ')(#[0-9a-f]{3,6})'/g, replace: (_, head, i, h) => `${head}var(--dens-ink-${i}, ${h})'` },
  // Harita: koyu altlık, tema değişince aynı yerden yeniden kurulur; işaretin adı haritaya eklenince yazılır.
  { file: "src/components/StockMap.jsx", find: "import { shortTon } from '../lib/format';", replace: "import { shortTon } from '../lib/format';\nimport { NIGHT, nightMap } from '../lib/nightMap';\nimport { solid, useTheme } from '../lib/theme';" },
  { file: "src/components/StockMap.jsx", find: "const BASE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';", replace: "const BASE = { light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json', dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json' };" },
  { file: "src/components/StockMap.jsx", find: "const LOCAL_STYLE = {", replace: "const localStyle = (sea, land, line) => ({" },
  { file: "src/components/StockMap.jsx", find: /'#e3e8ec'([\s\S]*?)'#fafaf8'([\s\S]*?)'#d5d9de'([\s\S]*?\n)\};/, replace: (_, a, b, c) => `sea${a}land${b}line${c}});\nconst LOCAL = { light: localStyle('#e3e8ec', '#fafaf8', '#d5d9de'), dark: localStyle(NIGHT.sea, NIGHT.land, NIGHT.line) };` },
  { file: "src/components/StockMap.jsx", find: "color: !o ? 'rgba(0,0,0,0)' : look === AGE ? bandOf(o.q ? Math.round(o.d / o.q) : 0).c : look.color(o.top) }", replace: "color: !o ? 'rgba(0,0,0,0)' : solid(look === AGE ? bandOf(o.q ? Math.round(o.d / o.q) : 0).c : look.color(o.top)) }" },
  { file: "src/components/StockMap.jsx", find: "[ready, setReady] = useState(0);", replace: "[ready, setReady] = useState(0), theme = useTheme(), stay = useRef(null);" },
  { file: "src/components/StockMap.jsx", find: "useMemo(() => areasOf(mode, shown, look), [mode, shown, look])", replace: "useMemo(() => areasOf(mode, shown, look), [mode, shown, look, theme])" },
  { file: "src/components/StockMap.jsx", find: "style: BASE, bounds: VIEW[mode], fitBoundsOptions: { padding: 24 },", replace: "...(stay.current || { bounds: VIEW[mode], fitBoundsOptions: { padding: 24 } })," },
  { file: "src/components/StockMap.jsx", find: "map.current = m;\n", replace: "map.current = m;\n    m.setStyle(BASE[theme], { transformStyle: (_, next) => (theme === 'dark' ? nightMap(next) : next) });\n" },
  { file: "src/components/StockMap.jsx", find: "m.setStyle(LOCAL_STYLE)", replace: "m.setStyle(LOCAL[theme])" },
  { file: "src/components/StockMap.jsx", find: "['==', ['get', 'place'], ''], '#c9ced6', ['get', 'color']]", replace: "['==', ['get', 'place'], ''], theme === 'dark' ? NIGHT.line : '#c9ced6', ['get', 'color']]" },
  { file: "src/components/StockMap.jsx", find: "['==', ['get', 'place'], ''], 0, 0.26]", replace: "['==', ['get', 'place'], ''], 0, theme === 'dark' ? 0.3 : 0.26]" },
  { file: "src/components/StockMap.jsx", find: "return () => { clearTimeout(slow); ro.disconnect(); m.remove(); map.current = null; };\n  }, []);", replace: "return () => { stay.current = { center: m.getCenter(), zoom: m.getZoom() }; clearTimeout(slow); ro.disconnect(); m.remove(); map.current = null; };\n  }, [theme]);" },
  { file: "src/components/StockMap.jsx", find: "const LOCALE = { ", replace: "const LOCALE = { 'Map.Title': 'Harita', 'Marker.Title': 'Yer', " },
  // Yer adı önce işaretin altını dener, sığmazsa üstünü, sağını, solunu: en az örteni seçer, başka işareti kapatmaz, kenarda içeri kayar (--dx). Hiçbiri olmazsa gizlenir.
  {
    file: "src/components/StockMap.jsx",
    find: /const declutter = \(\) => \{[\s\S]*?\n  \};\n/,
    replace: () => `const declutter = () => {
    if (!box.current) return;
    const room = box.current.getBoundingClientRect(), ctl = box.current.parentElement.querySelector('.mp-ctl');
    const hit = (a, list) => list.some((t) => a.left < t.right + 3 && a.right > t.left - 3 && a.top < t.bottom + 2 && a.bottom > t.top - 2);
    const inside = (a) => a.left > room.left + 3 && a.right < room.right - 3 && a.top > room.top + 3 && a.bottom < room.bottom - 3;
    const over = (a, d) => (Math.max(0, Math.min(a.right, d.right) - Math.max(a.left, d.left)) * Math.max(0, Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top))) / (d.width * d.height);
    const all = pins.current.map(({ el, on }) => ({ el, on, dot: el.querySelector('i').getBoundingClientRect() })).sort((a, b) => b.on - a.on), taken = ctl ? [ctl.getBoundingClientRect()] : [];
    all.forEach(({ el, on, dot }, i) => {
      delete el.dataset.compact;
      const spots = ['below', 'above', 'right', 'left'].map((at, side) => {
        el.dataset.at = at; el.style.setProperty('--dx', '0px');
        const b = el.querySelector('span').getBoundingClientRect(), dx = Math.max(0, room.left + 4 - b.left) - Math.max(0, b.right - room.right + 4), go = side < 2 && Math.abs(dx) < b.width / 2 - 8 ? dx : 0;
        const r = { left: b.left + go, right: b.right + go, top: b.top, bottom: b.bottom };
        return { at, r, go, cover: Math.max(0, ...all.map((o) => (o.el === el ? 0 : over(r, o.dot)))) };
      });
      const bigger = all.slice(0, i).map((o) => o.dot);
      const free = spots.filter(({ r, cover }) => cover < 0.3 && (inside(r) || !inside(dot)) && !hit(r, taken) && !hit(r, bigger)).sort((a, b) => a.cover - b.cover)[0], spot = free || spots[0];
      el.dataset.at = spot.at; el.style.setProperty('--dx', \`\${spot.go}px\`);
      if (free || on) taken.push(spot.r); else el.dataset.compact = '';
    });
  };
`,
  },
  // Dar karede "ton" alt satıra iner ve gizlenir, rakam kalır
  { file: "src/components/TreeMap.jsx", find: "<span>{ton(x.q)}</span>", replace: "<span>{ton(x.q).replace(' bin', '\\u00a0bin')}</span>" },
  { file: "src/screens/StatusBoard.jsx", find: "gününden bu yana {signed(last.q - first.q, fmtTon)}", replace: "gününden bu yana {signed(last.q - first.q, fmtTon).replaceAll(' ', '\\u00a0')}" },
  {
    file: "src/components/StockMap.jsx",
    find: "return { el, on: p.n === selected, marker: new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(m) };",
    replace: "const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([p.lng, p.lat]).addTo(m);\n      el.setAttribute('aria-label', `${p.n}, ${look.note(p).replaceAll(' · ', ', ')}`);\n      return { el, on: p.n === selected, marker };",
  },
  // ── Palet: markanın yeşili, koyu temada açılmış tonlar ──
  { file: "src/data/palettes.js", find: 'export const DEFAULT_PALETTE = "aurora";', replace: 'export const DEFAULT_PALETTE = "stock";' },
  {
    file: "src/data/palettes.js",
    find: '{ id: "aurora", name: "Aurora",',
    replace: `{ id: "stock", name: "Stock", swatch: ["#0d8a6a", "#35c397", "#98ecd1"], from: "#0d8a6a", via: "#0d8a6a", to: "#35c397", deep: "#0a4336", ink: "#0a6f55", btn: "#0b7a5e", accent: "#0d8a6a", chart: "#0d8a6a", glow: "#74e2bf",
    create: "linear-gradient(90deg, #0a6f55, #0d8a6a 52%, #35c397)", logo: ["#0d8a6a", "#0a6f55", "#0a4336"], dark: { accent: "#35c397", ink: "#57d6ae", btn: "#0f7f62", chart: "#35c397", deep: "#e9fbf5", glow: "#98ecd1", word: "#35c397" } },
  { id: "aurora", group: "gradient", name: "Aurora",`,
  },
  { file: "src/lib/prefs.js", find: "import { DEFAULT_PALETTE, PALETTES, paletteOf } from '../data/palettes';", replace: "import { DEFAULT_PALETTE, PALETTES, paletteOf } from '../data/palettes';\nimport { isDark, onTheme } from './theme';\nimport { rgbOf, tones } from './tones';" },
  // Eski varsayılan (Aurora) seçilmiş sayılmasın: seçim yeni anahtarda, sütun ve sayfa düzeni taşınır.
  { file: "src/lib/prefs.js", find: "const KEY = 'tyrostock.prefs.v1';", replace: "const KEY = 'tyrostock.prefs.v2', OLD = 'tyrostock.prefs.v1';" },
  {
    file: "src/lib/prefs.js",
    find: "const p = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };",
    replace: "const { accent, ...old } = JSON.parse(localStorage.getItem(OLD) || '{}');\n    const p = { ...DEFAULTS, ...old, ...(accent && accent !== 'aurora' && { accent }), ...JSON.parse(localStorage.getItem(KEY) || '{}') };",
  },
  { file: "src/lib/prefs.js", find: /const rgb = \(h\)[\s\S]*?(?=function applyPalette)/, replace: "" },
  {
    file: "src/lib/prefs.js",
    find: /function applyPalette\(id\) \{[\s\S]*?\n\}\n/,
    replace: `function applyPalette(id) {
  const p = paletteOf(id), root = document.documentElement, t = tones(p, isDark());
  root.dataset.palette = p.id;
  const set = {
    '--tc-accent': t.accent, '--tc-accent-rgb': rgbOf(t.accent), '--tc-accent-ink': t.ink, '--tc-accent-btn': t.btn, '--tc-chart': t.chart, '--tc-deep': t.deep, '--tc-glow': t.glow,
    '--ts-from': p.from, '--ts-via': p.via, '--ts-to': p.to, '--logo-w1': t.word,
  };
  for (const [k, v] of Object.entries(set)) root.style.setProperty(k, v);
}
`,
  },
  { file: "src/lib/prefs.js", find: "DEFAULT_PALETTE : state.accent);\napply();", replace: "DEFAULT_PALETTE : state.accent);\napply();\nonTheme(apply);" },
  // ── Kişi menüsü: fotoğraf, unvan, tema düğmesi ──
  { file: "src/components/Icons.jsx", find: "Csv01Icon, HelpCircleIcon,\n}", replace: "Csv01Icon, HelpCircleIcon, Moon02Icon, Sun03Icon, UserSettings01Icon,\n}" },
  { file: "src/components/Icons.jsx", find: "help: HelpCircleIcon,\n}", replace: "help: HelpCircleIcon, moon: Moon02Icon, sun: Sun03Icon, shield: UserSettings01Icon,\n}" },
  { file: "src/components/UserMenu.jsx", find: "import { Icon } from './Icons';", replace: "import { setTheme, useTheme } from '../lib/theme';\nimport { Avatar } from './Avatar';\nimport { Icon } from './Icons';" },
  { file: "src/components/UserMenu.jsx", find: /export const initialsOf = [^\n]*\n\n/, replace: "" },
  { file: "src/components/UserMenu.jsx", find: "const palette = paletteOf(usePrefs().accent);", replace: "const palette = paletteOf(usePrefs().accent), dark = useTheme() === 'dark';" },
  { file: "src/components/UserMenu.jsx", find: `const avatar = ${PHOTO};`, replace: "const avatar = <Avatar user={user} />;" },
  { file: "src/components/UserMenu.jsx", find: "aria-label={`${user.name} — hesap menüsü`}", replace: "aria-label={`${user.name}, hesap menüsü`}" },
  { file: "src/components/UserMenu.jsx", find: "<small translate=\"no\">{user.email || user.role}</small>", replace: "<small>{user.role || user.email}</small>" },
  { file: "src/components/UserMenu.jsx", find: `<b className="ts-label">Tema</b>`, replace: `<b className="ts-label">Renk</b>` },
  { file: "src/components/UserMenu.jsx", find: `<button type="button" role="menuitem" className="ts-pop-item" data-sub=""`, replace: `${MENU_THEME}\n              <button type="button" role="menuitem" className="ts-pop-item" data-sub=""` },
  { file: "src/components/UserMenu.jsx", find: `<span className="ts-label">Tema</span><PaletteSwatch`, replace: `<span className="ts-label">Renk</span><PaletteSwatch` },
  { file: "src/components/UserMenu.jsx", find: `<Flyout anchor={row} label="Tema">`, replace: `<Flyout anchor={row} label="Renk">` },
  {
    file: "src/components/UserMenu.jsx",
    find: `{['solid', 'gradient'].map((g) => <div key={g} role="group" aria-label={g}><hr /><div lang="en" className="ts-pop-label">{g}</div>`,
    replace: `{[['solid', 'Düz'], ['gradient', 'Geçişli']].map(([g, l]) => <div key={g} role="group" aria-label={l}><hr /><div className="ts-pop-label">{l}</div>`,
  },
  { file: "src/lib/store.jsx", find: "role: 'tyro Stock' }", replace: "role: auth.account?.title || '', photo: auth.account?.photo }" },
  { file: "src/screens/Profile.jsx", find: "import { PaletteSwatch, initialsOf } from '../components/UserMenu';", replace: "import { setTheme, useTheme } from '../lib/theme';\nimport { Avatar } from '../components/Avatar';\nimport { PaletteSwatch } from '../components/UserMenu';" },
  { file: "src/screens/Profile.jsx", find: `${PHOTO}<div><h2 translate="no">{user.name}</h2><p translate="no">{user.email || 'Microsoft hesabıyla giriş yapılmadı'}</p></div>`, replace: `<Avatar user={user} /><div><h2 translate="no">{user.name}</h2><p>{user.role || 'Microsoft hesabıyla giriş yapılmadı'}</p></div>` },
  { file: "src/screens/Profile.jsx", find: "const { accent, pageSize } = usePrefs();", replace: "const { accent, pageSize } = usePrefs(), theme = useTheme();" },
  { file: "src/screens/Profile.jsx", find: `<Box title="Renk teması"><div className="pf-themes"`, replace: `<Box title="Görünüm"><Row label="Tema" hint="Bütün tyro uygulamalarında geçerli"><Seg label="Tema" value={theme} onChange={setTheme} options={[['light', 'Aydınlık', 'sun'], ['dark', 'Koyu', 'moon']]} /></Row></Box>\n      <Box title="Renk teması"><div className="pf-themes"` },
  { file: "src/screens/Help.jsx", find: "'Sol alttaki adınıza basıp Tema\\'yı seçin.'", replace: "'Sol alttaki adınıza basıp Renk\\'i seçin. Koyu tema da aynı menüde.'" },
  // ── Ortak dil: sayı, ad, kısayol ──
  { file: "src/lib/format.js", find: /export const fmt = [\s\S]*?(?=export const splitUnit)/, replace: FORMAT },
  // Dar sütunun tepesinde birim yazılmaz ("32,8 bin"): panelin başlığı ve ipucu zaten söylüyor.
  { file: "src/screens/Home.jsx", find: "import { fN, fmt, fmtTon,", replace: "import { barTon, fN, fmt, fmtTon," },
  { file: "src/screens/Home.jsx", find: /short: shortTon/g, replace: "short: barTon" },
  { file: "src/screens/Home.jsx", find: "<span>{shortTon(D.ag[b.k])}<em>", replace: "<span>{barTon(D.ag[b.k])}<em>" },
  { file: "src/screens/Home.jsx", find: 'note="stok miktarı, gün aralığına göre"', replace: "note={`stok miktarı (${MEASURE.chart}), gün aralığına göre`}" },
  { file: "src/data/nav.js", find: "label: 'AI | İçgörüler'", replace: "label: 'İçgörüler'" },
  { file: "src/lib/filters.js", find: "return n ? (c ? `${c} — ${n}` : n) : c; };", replace: "return n || c; };" },
  { file: "src/components/TrendPanel.jsx", find: "bütün traderları kapsar", replace: "bütün sorumluları kapsar" },
  { file: "src/screens/StatusBoard.jsx", find: "farklı trader sayısı", replace: "farklı sorumlu sayısı" },
  { file: "src/screens/StatusReport.jsx", find: "['traderName', 'Trader adı', 20]", replace: "['traderName', 'Ürün sorumlusu', 20]" },
  { file: "src/lib/breakdown.js", find: "<title>tyro Stock — ${esc(tab.l)} kırılımı</title>", replace: "<title>tyro Stock · ${esc(tab.l)} kırılımı</title>" },
  { file: "src/App.jsx", find: "import { installTips } from './lib/tips';", replace: "import { installTips } from './lib/tips';\nimport { keys } from './lib/keys';" },
  { file: "src/App.jsx", find: "'Ctrl+K ile ürün, tesis ya da sorumlu arayabilirsiniz.'", replace: "matchMedia('(pointer: coarse)').matches ? 'Üstteki kutudan ürün, tesis ya da sorumlu arayabilirsiniz.' : `${keys('K')} ile ürün, tesis ya da sorumlu arayabilirsiniz.`" },
  { file: "src/App.jsx", find: "<>{greeting()}, <span translate=\"no\">{name}</span></>", replace: "<>{greeting()}, <b translate=\"no\">{name}</b></>" },
  {
    file: "src/App.jsx",
    find: "onToggle={() => (compact ? setNav(true) : setPrefs({ sidebarHidden: !sidebarHidden }))}",
    replace: "onToggle={fold}",
  },
  {
    file: "src/App.jsx",
    find: "useEffect(() => { if (!compact) setNav(false); }, [compact]);",
    replace: `useEffect(() => { if (!compact) setNav(false); }, [compact]);
  const fold = () => (compact ? setNav((on) => !on) : setPrefs({ sidebarHidden: !sidebarHidden })), side = useRef(fold); side.current = fold;
  useEffect(() => {
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); side.current(); } };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, []);`,
  },
  { file: "src/components/Shell.jsx", find: "import { fN } from '../lib/format';", replace: "import { fN } from '../lib/format';\nimport { keys } from '../lib/keys';" },
  { file: "src/components/Shell.jsx", find: 'aria-keyshortcuts="Control+K"', replace: 'aria-keyshortcuts="Meta+K Control+K"' },
  { file: "src/components/Shell.jsx", find: "<kbd>Ctrl K</kbd>", replace: "<kbd>{keys('K')}</kbd>" },
  { file: "src/components/Shell.jsx", find: 'title="Kenar çubuğu"', replace: "aria-keyshortcuts=\"Meta+B Control+B\" title={`Kenar çubuğu (${keys('B')})`}" },
  // Arama sonucu açık kalıp sağdaki düğmeleri örtmesin: odak kutudan çıkınca kapanır.
  { file: "src/components/Shell.jsx", find: '<div className="ts-searchbox" ref={box} role="search">', replace: '<div className="ts-searchbox" ref={box} role="search" onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>' },
  { file: "src/screens/Help.jsx", find: "import { BANDS } from '../lib/aging';", replace: "import { BANDS } from '../lib/aging';\nimport { keys } from '../lib/keys';" },
  { file: "src/screens/Help.jsx", find: "'Üstteki arama (Ctrl+K) ve Filtreler düğmesi bu bölümün ekranlarında ortaktır. Ham Veriler filtreden etkilenmez.'", replace: "`Üstteki arama (${keys('K')}) ve Filtreler düğmesi bu bölümün ekranlarında ortaktır. Ham Veriler filtreden etkilenmez.`" },
  // Kadro değişti: önceki sürümün sakladığı satırlar ve süzgeç eski adları taşıyordu. Sürüm v12, öncekiler silinir
  // (bütün tyro uygulamaları aynı tarayıcı alanını paylaşıyor).
  { file: "src/lib/store.jsx", find: "save('tyrostock.v12.gemini_key', null);", replace: "for (const k of Object.keys(localStorage)) if (/^tyrostock\\.v\\d+\\./.test(k) && !k.startsWith('tyrostock.v12.')) save(k, null);" },
  // ── Yükleme ve giriş sahnesi yeşil ──
  { file: "src/lib/crates.js", find: "const AURORA = [[45, 212, 160], [59, 130, 246], [139, 92, 246]], NIGHT = [24, 34, 92];", replace: "const AURORA = [[152, 236, 209], [53, 195, 151], [13, 126, 108]], NIGHT = [8, 46, 40];" },
  { file: "src/lib/crates.js", find: "rgba(6,9,32,", replace: "rgba(2,18,15," },
  { file: "src/components/CrateStack.jsx", find: /rgba\(96,132,255,/g, replace: "rgba(72,210,165," },
  { file: "src/components/CrateStack.jsx", find: "rgba(10,14,48,0.5)", replace: "rgba(4,28,23,0.5)" },
  { file: "src/components/CrateStack.jsx", find: "rgba(190,205,255,", replace: "rgba(190,245,225," },
  { file: "src/components/StockYard.jsx", find: /rgba\(120,150,255,/g, replace: "rgba(96,222,180," },
  // ── Veri setleri: birim, mal kodu, seçici (`overlay/src/demoSets.js`) ──
  // Ekranların "kg" ve "ton" yazdığı her yer seçili setin birimini okur; eşleşmeyen satır sync'i durdurur.
  ...["lib/analysis.js", "lib/breakdown.js", "lib/filters.js", "screens/StockReport.jsx", "screens/RawData.jsx", "screens/Breakdown.jsx", "screens/ErpData.jsx", "screens/StatusReport.jsx", "screens/StatusCompare.jsx", "screens/Risk.jsx", "screens/Home.jsx"]
    .map((f) => ({ file: `src/${f}`, find: /^/, replace: `import { ${f === "lib/filters.js" ? "STOCK_CODE" : "MEASURE"} } from '../demoSets';\n` })),
  { file: "src/lib/format.js", find: /^/, replace: "import { MEASURE } from '../demoSets';\n" },
  ...[
    ["lib/analysis.js", "${fN(critQty)} kg.", "${fN(critQty)} ${MEASURE.word}."],
    ["lib/analysis.js", "p.q >= 1000", "p.q >= MEASURE.floor"],
    ["lib/breakdown.js", "'Toplam Miktar (kg)'", "`Toplam Miktar (${MEASURE.word})`"],
    ["lib/breakdown.js", "${fN(t.total)} kg</dd>", "${fN(t.total)} ${MEASURE.word}</dd>"],
    ["lib/breakdown.js", ">Miktar (kg)</th>", ">Miktar (${MEASURE.word})</th>"],
    ["lib/filters.js", "/^[123]/.test(", "STOCK_CODE.test("],
    ["screens/StockReport.jsx", "'Toplam Miktar (kg)'", "`Toplam Miktar (${MEASURE.word})`"],
    ["screens/RawData.jsx", "`${fN(v)} kg`", "`${fN(v)} ${MEASURE.word}`"],
    ["screens/Breakdown.jsx", "'Miktar (kg)'", "`Miktar (${MEASURE.word})`"],
    ["screens/Breakdown.jsx", "`${fN(v)} kg`", "`${fN(v)} ${MEASURE.word}`"],
    ["screens/Breakdown.jsx", "{fN(r.total)} kg<", "{fN(r.total)} {MEASURE.word}<"],
    ["screens/ErpData.jsx", "range('Miktar (kg)',", "range(`Miktar (${MEASURE.word})`,"],
    ["screens/StatusReport.jsx", "{num(s.q)} kg,", "{num(s.q)} {MEASURE.word},"],
    ["screens/StatusReport.jsx", "miktarlar kg.", "miktarlar {MEASURE.word}."],
    ["screens/StatusCompare.jsx", "q0: `${dmy(compare)} (kg)`, q: `${dmy(date)} (kg)`, d: 'Değişim (kg)'", "q0: `${dmy(compare)} (${MEASURE.word})`, q: `${dmy(date)} (${MEASURE.word})`, d: `Değişim (${MEASURE.word})`"],
    ["screens/StatusCompare.jsx", "Miktarlar kg.", "Miktarlar {MEASURE.word}."],
    ["screens/Risk.jsx", 'info="En az 1 ton stoğu olan ürünler."', "info={`En az ${MEASURE.least} stoğu olan ürünler.`}"],
    ["screens/StatusBoard.jsx", "import { fN, fmtTon,", "import { columnScale, fN, fmtTon,"],
    ["screens/StatusBoard.jsx", /const bin = \(v\) => [^\n]*\n/, ""],
    ["screens/StatusBoard.jsx", "big = max >= 1e6;", "[unit, top] = columnScale(max);"],
    ["screens/StatusBoard.jsx", "note={big ? 'ay sonu stoğu, bin ton' : 'ay sonu stoğu, ton'}", "note={`ay sonu stoğu, ${unit}`}"],
    ["screens/StatusBoard.jsx", "{big ? bin(p.q) : fN(p.q / 1000)}", "{top(p.q)}"],
    ["lib/status.js", "const MASS = { KG: 1, TON: 1000, MT: 1000, GR: 0.001 };", "import { MASS, SAMPLE_CODE } from '../demoSets';"],
    ["lib/status.js", "seed: item.startsWith('T')", "seed: SAMPLE_CODE.test(item)"],
  ].map(([f, find, replace]) => ({ file: `src/${f}`, find, replace })),
  // Süzgeç şirket, ürün ve tesis adı tutuyor: her setin kendi kaydı var.
  { file: "src/lib/store.jsx", find: "import { notify } from './notify';", replace: "import { notify } from './notify';\nimport { setKey } from '../demoSets';" },
  { file: "src/lib/store.jsx", find: /'tyrostock\.v12\.gfilter'/g, replace: "setKey('tyrostock.v12.gfilter')" },
  // ── TYRO ve derine inme: kitin küresi, önerisi ve ışığı (`components/Tyro.jsx`), tek ayrıntı çekmecesi (`components/Drill.jsx`) ──
  // Üst şerit ailedeki sırayla: rapor bilgisi, veri seti, arama, "?", küre. Telefonda veri seti ve "?" hesap menüsünde.
  ...[
    ["components/Shell.jsx", "import { UserMenu } from './UserMenu';", "import { SetSeat } from './SetSeat';\nimport { TyroSeat } from './Tyro';\nimport { UserMenu } from './UserMenu';"],
    ["components/Shell.jsx", "{!status && <Search go={go} />}", "{!compact && <SetSeat />}\n      {!status && <Search go={go} />}\n      <TyroSeat page={page} compact={compact} />"],
    ["components/Shell.jsx", /<span>Rapor tarihi <b>/g, "<span><em>Rapor tarihi </em><b>"],
    ["components/Shell.jsx", "</b> / {fN(rows.length)} satır</span>", "</b><em> / {fN(rows.length)}</em> satır</span>"],
    ["components/UserMenu.jsx", "import { Icon } from './Icons';", "import { adminLabel } from '../tyro-brand/tyroApps.js';\nimport { openTyroApp } from '../tyro-brand/tyroPassage.js';\nimport { Icon } from './Icons';\nimport { SetRows } from './SetSeat';\nimport { guide } from './Tyro';"],
    ["components/UserMenu.jsx", "{item('user', 'Profilim', onProfile)}\n", "{item('user', 'Profilim', onProfile)}\n              {item('shield', adminLabel(), () => openTyroApp('admin'))}\n"],
    ["components/UserMenu.jsx", "{item('gear', 'Ayarlar', onSettings)}\n", "{item('gear', 'Ayarlar', onSettings)}\n              {compact && <>{item('help', 'Nasıl okunur?', guide)}<SetRows /></>}\n"],
    ["App.jsx", "import { LoadStage } from './components/LoadStage';", "import { LoadStage } from './components/LoadStage';\nimport { Drill } from './components/Drill';\nimport { DayFact, LightProvider, PageHint, Toasts } from './components/Tyro';"],
    ["App.jsx", "tabIndex={-1} key={at.id}>", "tabIndex={-1} key={at.id}><PageHint page={page} />"],
    ["App.jsx", "'Stok yaşlandırmanın bugünkü görünümü'", "s.rows.length > 0 && <DayFact />"],
    ["App.jsx", "<Notices />\n", "<Notices />\n      <Drill />\n      <Toasts />\n"],
    ["App.jsx", "<StatusProvider><Shell /></StatusProvider>", "<StatusProvider><LightProvider><Shell /></LightProvider></StatusProvider>"],
    // Yaşlandırma: depo sayısı, yaş şeridi, yaş sütunları, tesis türleri ve haritadaki ürün satırı da açılır
    ["screens/Home.jsx", "import { useStock } from '../lib/store';", "import { drill, goTo } from '../lib/drill';\nimport { useStock } from '../lib/store';"],
    // Rakamın altındaki not yanındaki ipucunun aynısıydı; kritik stoğun payı selamın altında yazıyor
    ["screens/Home.jsx", /note: '(?:miktar × birim fiyat|miktar ağırlıklı|öz, fason ve dış|tesislerdeki ambar|farklı ürün adı)', /g, ""],
    ["screens/Home.jsx", "note: `${pct((crit / total) * 100)}, 180 gün ve üzeri`, ", ""],
    ["screens/Home.jsx", "{ k: 'wh', still: true,", "{ k: 'wh', to: 'stock',"],
    ["screens/Home.jsx", "onClick={() => setMetric(k.k)} aria-label={`${k.label} ${k.v}, eğilimi aç`}", "onClick={() => (k.to ? goTo(k.to) : setMetric(k.k))} aria-label={`${k.label} ${k.v}, ${k.to ? 'raporu' : 'eğilimi'} aç`}"],
    ["screens/Home.jsx", "<AgingBar ag={D.ag} total={D.s.totalQty} />", "<AgingBar ag={D.ag} total={D.s.totalQty} onPick={(k) => drill({ type: 'bucket', k })} />"],
    ["screens/Home.jsx", /<div key=\{b\.k\} (data-tip=[^\n]*?<small>\{b\.k\}<\/small>)<\/div>/, (_, body) => `<button key={b.k} type="button" disabled={!D.ag[b.k]} aria-label={\`\${b.k} gün: \${fmtTon(D.ag[b.k])}\`} onClick={() => drill({ type: 'bucket', k: b.k })} ${body}</button>`],
    ["screens/Home.jsx", /<div className="sx-row">([^\n]*?)<\/div><\/li>/, (_, body) => `<button type="button" className="sx-row" onClick={() => drill({ type: 'kind', k: t.k })}>${body}</button></li>`],
    ["components/PlacePanel.jsx", "import { useEffect, useMemo, useRef, useState } from 'react';", "import { useEffect, useMemo, useRef, useState } from 'react';\nimport { drill } from '../lib/drill';"],
    ["components/PlacePanel.jsx", "{l2 ? list.map((x) => <Row key={x.n} x={x} max={max} sub={`$${fmt(x.v)}`} />)", "{l2 ? list.map((x) => <Row key={x.n} x={x} max={max} sub={`$${fmt(x.v)}`} onClick={() => drill({ type: 'product', name: x.n })} />)"],
    ["components/TrendPanel.jsx", "import { Icon } from './Icons';", "import { TrendFoot } from './Drill';\nimport { Icon } from './Icons';"],
    ["components/TrendPanel.jsx", "eğilimi`} onClose={onClose}>", "eğilimi`} onClose={onClose} foot={<TrendFoot k={metric.k} onClose={onClose} />}>"],
    // Risk Radarı: kendi çekmeceleri ortak çekmeceye devreder
    ["screens/Risk.jsx", "import { useStock } from '../lib/store';", "import { drill } from '../lib/drill';\nimport { useStock } from '../lib/store';"],
    ["screens/Risk.jsx", /export function ProductPanel\([\s\S]*?(?=function Ranking\()/, ""],
    ["screens/Risk.jsx", /const \[open, setOpen\] = useState\(null\);\s*const close = \(\) => setOpen\(null\), /, "const "],
    ["screens/Risk.jsx", ", band = open?.band && R.bands.find((b) => b.k === open.band);", ";"],
    ["screens/Risk.jsx", /\n *\{open\?\.product && [\s\S]*?\n(?= *<\/>)/, "\n"],
    ["screens/Risk.jsx", /setOpen\(\{ band: b\.k \}\)/g, "drill({ type: 'band', k: b.k })"],
    ["screens/Risk.jsx", "setOpen({ bucket: b.k })", "drill({ type: 'bucket', k: b.k, by: 'v' })"],
    ["screens/Risk.jsx", /setOpen\(\{ product \}\)/g, "drill({ type: 'product', name: product })"],
    ["screens/Risk.jsx", "import { Age, AgingBar, Card, Drawer, Empty, Meter, Seg }", "import { Age, Card, Empty, Meter, Seg }"],
    ["screens/Risk.jsx", "import { groupRows, riskOf }", "import { riskOf }"],
    // Raporlar: satıra basınca ayrıntısı, adresteki bölümle açılış
    ["screens/Breakdown.jsx", "import { useStock } from '../lib/store';", "import { drillTab, sectionOf } from '../lib/drill';\nimport { useStock } from '../lib/store';"],
    ["screens/Breakdown.jsx", "useState('grp')", "useState(() => sectionOf(TABS.map((t) => t.id), 'grp'))"],
    ["screens/Breakdown.jsx", /<tr key=\{r\.n\}>(<th scope="row"[^\n]*?)<span>\{r\.n\}<\/span>/, (_, th) => `<tr key={r.n} data-go="" onClick={() => drillTab(id, r.n)}>${th}<button type="button"><span>{r.n}</span></button>`],
    ["screens/Breakdown.jsx", "<li key={r.n}><b title={r.n}>{r.n}</b>", `<li key={r.n} data-go="" onClick={() => drillTab(id, r.n)}><b title={r.n}><button type="button">{r.n}</button></b>`],
    ["screens/StockReport.jsx", "import { useStock } from '../lib/store';", "import { drill } from '../lib/drill';\nimport { useStock } from '../lib/store';"],
    ["screens/StockReport.jsx", "<tr key={g.key}>", `<tr key={g.key} data-go="" onClick={() => drill({ type: 'facility', id: g.tk })}>`],
    ["screens/StockReport.jsx", "{g[k]}</td>))}</tr>", `{k === 'tn' ? <button type="button">{g[k]}</button> : g[k]}</td>))}</tr>`],
    ["screens/StatusBoard.jsx", "import { useStatus } from '../lib/statusStore';", "import { useStatus } from '../lib/statusStore';\nimport { goTo } from '../lib/drill';"],
    ["screens/StatusBoard.jsx", "<div key={c.k}><dt>{c.l}<Info>{c.tip}</Info></dt><dd><b>{c.v}</b>", "<div key={c.k} data-act=\"\"><dt>{c.l}<Info>{c.tip}</Info></dt><dd><button type=\"button\" aria-label={`${c.l} ${c.v}, listesini aç`} onClick={() => goTo('stok-durumu', { i: 'product', s: 'depot', t: 'trader' }[c.k])}><b>{c.v}</b></button>"],
    ["screens/StatusReport.jsx", "import { useStatus } from '../lib/statusStore';", "import { useStatus } from '../lib/statusStore';\nimport { sectionOf } from '../lib/drill';"],
    ["screens/StatusReport.jsx", "useState('product')", "useState(() => sectionOf(VIEWS.map(([k]) => k), 'product'))"],
  ].map(([f, find, replace]) => ({ file: `src/${f}`, find, replace })),
]
