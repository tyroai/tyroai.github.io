// Tanıtım sayfalarını (Hakkımızda · Ekibimiz) çizen modül bunu içe aktarır; metinler dil sözlüklerine
// bu sırada eklenir (bkz. data/dictionaries.js › addLocalePart). Parça çizilmeden önce çalışır.
import { parts } from "@/data/strings.public"
import { addLocalePart } from "@/data/dictionaries"

for (const [locale, part] of Object.entries(parts)) addLocalePart(locale, part)
