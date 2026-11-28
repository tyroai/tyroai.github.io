// OneNote parçasını kullanan modül bunu içe aktarır; metinler dil sözlüklerine bu sırada eklenir
// (bkz. data/dictionaries.js › addLocalePart). Parça çizilmeden önce çalışır, ham anahtar görünmez.
import { parts } from "@/data/strings.onenote"
import { addLocalePart } from "@/data/dictionaries"

for (const [locale, part] of Object.entries(parts)) addLocalePart(locale, part)
