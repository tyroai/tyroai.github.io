import { cn } from "@/lib/utils"

/**
 * Toast yüzeyi — sohbetteki "asistan çalışıyor" bildirimi de bunu kullanıyor.
 * İki bildirim aynı köşede üst üste çıkabiliyor; ayrı yüzeyler yazılsaydı
 * ikisi iki farklı üründen gelmiş gibi görünürdü.
 */
export const TOAST_SURFACE = cn(
  // Rozet 72px'e çıkınca `items-start` metni tepede asılı bırakıyordu; satır
  // artık ortalanıyor.
  "relative flex w-[min(470px,calc(100vw-2rem))] items-center gap-4 overflow-hidden",
  // Eşit iç boşluk: 72px rozetin çevresinde her kenardan 16px. Farklı
  // yatay/dikey değerler, rozet büyüdükten sonra kutuyu yamuk gösteriyordu.
  "rounded-2xl p-4",
  // Telefonda alt güvenli alan: iOS'ta ana ekran çubuğu ~34px ve sonner'ın
  // varsayılan boşluğu onu ancak sıyırıyor — bildirimin alt kenarı çubuğun
  // altında kalıyordu. Cihazda çubuk yoksa `env()` sıfır döner, yani
  // masaüstünde hiçbir şey değişmez.
  "mb-[env(safe-area-inset-bottom)]",
  // Near-black in both themes, translucent over a blur so whatever is behind
  // shows through just enough to read as glass rather than a solid block.
  "bg-[oklch(0.19_0.02_250/0.92)] backdrop-blur-2xl backdrop-saturate-150",
  // Emboss: a hairline highlight on the top edge, a hairline ring all round,
  // and a deep layered drop shadow to lift it off the page.
  "ring-1 ring-white/10",
  "shadow-[0_1px_0_0_rgb(255_255_255/0.10)_inset,0_24px_56px_-16px_rgb(0_0_0/0.55),0_8px_20px_-8px_rgb(0_0_0/0.4)]",
)

/**
 * Rozetin GEOMETRİSİ — iki toast da bunu kullanır (`DataRefreshToast`,
 * `UpdateToast`). Renk paylaşılmaz, çünkü o duruma ait; ayrışma riski
 * taşıyan şey ÖLÇÜdür: 72px'lik kutu, köşe yarıçapı, halka ve hale.
 * Kopyalansaydı biri büyüdüğünde iki bildirim yan yana farklı boyda
 * çizilirdi (`OverviewScrollHint` ve `RecipientField` kararlarının aynısı).
 */
export const TOAST_GLYPH_WRAP = "relative size-[4.5rem] shrink-0"
export const TOAST_GLYPH_BOX = cn(
  "relative grid size-[4.5rem] place-items-center rounded-2xl",
  "bg-white/[0.06] ring-1 ring-white/10",
)
export const TOAST_GLYPH_GLOW = "absolute -inset-1 rounded-2xl blur-md"

/**
 * İkincil düğme ("Tekrar dene", "Sonra"). Koyu yüzeyde çizildiği için
 * mürekkep beyaz; uygulamanın `Button` bileşeni buraya uymuyor (o tema
 * tokenlarıyla çalışıyor, bu yüzey temadan BAĞIMSIZ koyu).
 *
 * ⚠️ `min-h` DOKUNMA TABANI taşır: yoğunluk kuralı kök yazıyı %80'e kadar
 * kısıyor ve saf `py-1` bir düğmeyi 24px'in altına indirebilir.
 */
export const TOAST_BUTTON_GHOST = cn(
  "inline-flex items-center justify-center rounded-full border border-white/20 px-3.5",
  "text-[0.75rem] font-semibold text-white transition",
  "hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
  "[min-height:max(1.75rem,28px)]",
)
