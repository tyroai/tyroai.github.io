// ═══════════════════════════════════════════════════════════════════════════
// RENK TEMALARI: "Aurora" (tyro Stock'un kendi rengi, varsayılan) + tyro care'in yeşili + tyro web'in paletleri (adlar, sıra ve renkler aynı).
//   swatch : seçicideki noktalar        from · via · to : renk geçişi (avatar, selamlama)
//   ink : yazı, bağlantı (beyazda ≥ 4,5:1)   deep : büyük sayılar   chart : çubuk dolgusu   logo : işaretin üç tonu (ana · gölge · kıvrım)
//   accent · btn · create · text : yalnızca ötekilerden ayrılan paletlerde yazılır
// ═══════════════════════════════════════════════════════════════════════════
export const DEFAULT_PALETTE = "aurora";
export const PALETTES = [
  { id: "aurora", name: "Aurora", swatch: ["#2dd4a0", "#3b82f6", "#8b5cf6"], from: "#12a880", via: "#3b82f6", to: "#8b5cf6", deep: "#1f2a6b", ink: "#4649d1", btn: "#4f52e0", accent: "#6366f1", chart: "#4f7df3",
    create: "linear-gradient(90deg, #0a8465 0%, #2b69de 52%, #7a4be6 100%)", text: "linear-gradient(95deg, #0a9a77, #2f74ec 48%, #8250ea)", logo: ["#4f63ee", "#17b496", "#7c3aed"] },
  { id: "black", group: "solid", name: "Black", swatch: ["#000000"], from: "#000000", via: "#000000", to: "#000000", deep: "#000000", ink: "#000000", chart: "#404040", logo: ["#000000", "#000000", "#000000"] },
  { id: "periwinkle", group: "solid", name: "Periwinkle", swatch: ["#6d74b5"], from: "#6970af", via: "#6970af", to: "#6970af", deep: "#575d92", ink: "#575d92", chart: "#6d74b5", logo: ["#6d74b5", "#4b507f", "#262944"] },
  { id: "care", group: "gradient", name: "Emerald", swatch: ["#0b3f73", "#0a9071", "#d6e86b"], from: "#0b4f8f", via: "#0a9071", to: "#d6e86b", deep: "#0b3f73", ink: "#08705a", btn: "#0a7a65", accent: "#0a9071", chart: "#0a9071",
    create: "linear-gradient(90deg, #0b3f73 0%, #0a7272 52%, #17a884 100%)", logo: ["#0a9071", "#0b5a86", "#0b2f5c"] },
  { id: "fiesta", group: "gradient", name: "Insta", swatch: ["#feda77", "#dd2a7b", "#8134af"], from: "#515bd4", via: "#dd2a7b", to: "#feda77", deep: "#4f1d8f", ink: "#8134af", chart: "#dd2a7b", logo: ["#dd2a7b", "#ad339d", "#8134af"] },
  { id: "midnight", group: "gradient", name: "Midnight", swatch: ["#17243c", "#425c87", "#b7c9e3"], from: "#131e30", via: "#31456b", to: "#7e95bc", deep: "#17243c", ink: "#31456b", chart: "#7e95bc", logo: ["#5a76a3", "#425c87", "#17243c"] },
  { id: "cobalt-sky", group: "gradient", name: "Cobalt Sky", swatch: ["#2a58a4", "#3e6db8", "#8eb0e2"], from: "#2a58a4", via: "#3e6db8", to: "#8eb0e2", deep: "#1e4b96", ink: "#2a58a4", chart: "#6793d8", logo: ["#3e6db8", "#2a58a4", "#15386f"] },
  { id: "ocean-breeze", group: "gradient", name: "Ocean Breeze", swatch: ["#0077b6", "#00b4d8", "#48cae4"], from: "#03045e", via: "#0077b6", to: "#48cae4", deep: "#03045e", ink: "#0069a1", chart: "#00b4d8", logo: ["#00b4d8", "#0077b6", "#03045e"] },
  { id: "arctic-mint", group: "gradient", name: "Arctic Mint", swatch: ["#2563eb", "#22c1c3", "#a7f3d0"], from: "#2563eb", via: "#22c1c3", to: "#a7f3d0", deep: "#1d4ed8", ink: "#2563eb", chart: "#22c1c3", logo: ["#22c1c3", "#2563eb", "#1d4ed8"] },
  { id: "rose-blush", group: "gradient", name: "Rose Blush", swatch: ["#850e35", "#ee6983", "#ffc4c4"], from: "#a3164a", via: "#cc3c66", to: "#ee6983", deep: "#850e35", ink: "#850e35", chart: "#ee6983", logo: ["#f5899f", "#ee6983", "#850e35"] },
  { id: "peach-sorbet", group: "gradient", name: "Peach Sorbet", swatch: ["#ff835d", "#ffa583", "#db9df5"], from: "#ff835d", via: "#ffa583", to: "#ffd2c2", deep: "#b44e3a", ink: "#b24e3b", chart: "#ff835d", logo: ["#ffa583", "#ff835d", "#8c3a2c"] },
  { id: "sunset-gradient", group: "gradient", name: "Sunset Gradient", swatch: ["#ef5d0e", "#ff7b00", "#ffaa00"], from: "#ef5d0e", via: "#ff7b00", to: "#ffaa00", deep: "#b84c00", ink: "#b34a00", chart: "#ff7b00", logo: ["#ffaa00", "#ff7b00", "#b84c00"] },
  { id: "pastel-lavender", group: "gradient", name: "Pastel Lavender", swatch: ["#6247aa", "#b185db", "#c19ee0"], from: "#6247aa", via: "#b185db", to: "#c19ee0", deep: "#6247aa", ink: "#815ac0", chart: "#b185db", logo: ["#b185db", "#a06cd5", "#6247aa"] },
  { id: "evergreen", group: "gradient", name: "Evergreen", swatch: ["#1f5e43", "#2e7a57", "#4f9c79"], from: "#1f5e43", via: "#2e7a57", to: "#4f9c79", deep: "#1d5a40", ink: "#2b7452", chart: "#2e7d5b", logo: ["#2e7a57", "#1f5e43", "#0d3022"] },
  { id: "green-garden", group: "gradient", name: "Green Garden", swatch: ["#31572c", "#90a955", "#c5d566"], from: "#31572c", via: "#90a955", to: "#c5d566", deep: "#132a13", ink: "#4f772d", chart: "#4f772d", logo: ["#75ab2c", "#55762b", "#233464"] },
  { id: "fiery-red", group: "gradient", name: "Fiery Red", swatch: ["#621708", "#bc3908", "#f6aa1c"], from: "#621708", via: "#bc3908", to: "#f6aa1c", deep: "#220901", ink: "#941b0c", chart: "#bc3908", logo: ["#bc3908", "#941b0c", "#220901"] },
  { id: "chocolate-delight", group: "gradient", name: "Chocolate Delight", swatch: ["#210f04", "#690500", "#bb6b00"], from: "#210f04", via: "#690500", to: "#bb6b00", deep: "#210f04", ink: "#690500", chart: "#934b00", logo: ["#934b00", "#690500", "#210f04"] },
];
export const paletteOf = (id) => PALETTES.find((p) => p.id === id) || PALETTES[0];
