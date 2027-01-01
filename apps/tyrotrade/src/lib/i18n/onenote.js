import { parts } from "@/data/strings.onenote"
import { addLocalePart } from "@/data/dictionaries"

for (const [locale, part] of Object.entries(parts)) addLocalePart(locale, part)
