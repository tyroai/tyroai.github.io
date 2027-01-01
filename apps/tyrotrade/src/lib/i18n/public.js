import { parts } from "@/data/strings.public"
import { addLocalePart } from "@/data/dictionaries"

for (const [locale, part] of Object.entries(parts)) addLocalePart(locale, part)
