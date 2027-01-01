import { PERSONAL_STORAGE } from "@/lib/sessionCache"
import { fnv1a } from "@/lib/snapshot"
import type { Method, Row } from "./rows"

const KEY = PERSONAL_STORAGE.tibotReport.key
const VERSION = 4
const TEXT = new Set([3, 4, 6, 7, 10, 11, 12, 13, 14])
const RISING = new Set([0, 1])
const WIDTH = 15

export interface Saved {
  rows: Row[]
  asOf: string
  method: Method
}

async function through(data: BlobPart, stream: CompressionStream | DecompressionStream) {
  return new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer()
}

export async function pack({ rows, asOf, method }: Saved, who: string): Promise<string> {
  const words = new Map<string, number>()
  const cols = Array.from({ length: WIDTH }, (_, k) => {
    let before = 0
    return rows.map((r) => {
      const v = r[k]
      if (TEXT.has(k)) {
        const text = String(v)
        if (!words.has(text)) words.set(text, words.size)
        return words.get(text)
      }
      if (!RISING.has(k)) return v
      const step = Number(v) - before
      before = Number(v)
      return step
    })
  })
  const text = JSON.stringify({ v: VERSION, who, asOf, method, words: [...words.keys()], cols })
  const bytes = new Uint8Array(await through(text, new CompressionStream("gzip")))
  let out = ""
  for (let i = 0; i < bytes.length; i += 8192)
    out += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(out)
}

export async function unpack(data: string, who: string): Promise<Saved | null> {
  try {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const text = new TextDecoder().decode(await through(bytes, new DecompressionStream("gzip")))
    const saved = JSON.parse(text)
    if (saved.v !== VERSION || saved.who !== who || saved.cols?.length !== WIDTH) return null
    const sum = [0, 0]
    const rows = (saved.cols[0] as number[]).map((_, i) =>
      (saved.cols as number[][]).map((col, k) => {
        if (TEXT.has(k)) return saved.words[col[i]] as string
        return RISING.has(k) ? (sum[k] += col[i]) : col[i]
      }),
    ) as Row[]
    return { rows, asOf: saved.asOf, method: saved.method }
  } catch {
    return null
  }
}

export async function readSaved(account: string): Promise<Saved | null> {
  try {
    const data = window.localStorage.getItem(KEY)
    return data ? await unpack(data, fnv1a(account)) : null
  } catch {
    return null
  }
}

export async function writeSaved(account: string, saved: Saved, still: () => boolean) {
  try {
    const data = await pack(saved, fnv1a(account))
    if (still()) window.localStorage.setItem(KEY, data)
  } catch {
  }
}
