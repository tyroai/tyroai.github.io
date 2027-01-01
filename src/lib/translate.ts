export type TranslateVars = Record<string, unknown>

export type Translate = {
  (key: string, vars?: TranslateVars): string
  (key: string, fallback: string | undefined, vars?: TranslateVars): string
}
