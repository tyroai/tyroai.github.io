import { SERIES_TOKENS } from "@/components/chat/chartTokens"

// Bu yıl en güçlü (ilk seri), geçen yıl ikinci seri; ortalama nötr ve noktalı çizilir (palete bağlı bir ton soluk kalabilir).
export const LINE_COLORS = [SERIES_TOKENS[0], SERIES_TOKENS[1], "var(--muted-foreground)"]

/** Gösterge işareti çizgi türü: Legend `kind` değerleri. */
export const LINE_KINDS = ["line", "line", "dash"]

/** PNG anahtarı CSS değişken adı ister (`--series-1`); `var(--x)` içinden çıkarılır. */
export const LINE_VARS = LINE_COLORS.map((c) => c.slice(4, -1))
