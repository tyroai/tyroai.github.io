// Uyumun sözü: ipuçları hep aynı sözcükle ve sayıyla başlar; sıfırsa nedeni yanındadır.
import { num } from "@tyro/ui"

export const kmText = (x) => `${num(x, x < 10 ? 1 : 0)} km`
export const fitTip = (c, f = c.fit) => `Uyum ${f.score}${f.clash ? `, ${kmText(f.clash.km)} ötede ${f.clash.name} var` : ""}. ${c.name}, ${c.wait} gündür ${c.stageName.toLocaleLowerCase("tr")} adımında${c.missing.length ? `, ${c.missing.length} belge eksik` : ""}`
