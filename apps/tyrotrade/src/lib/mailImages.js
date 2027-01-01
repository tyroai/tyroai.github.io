import { graphGet, STATUS } from "@/lib/graph"
import { FEED } from "@/lib/mailImagePolicy"
import { imageRatio, shrinkDataUrl } from "@/lib/imageShrink"

export async function fetchInlineImages(instance, account, id, variant = "hero") {
  const cfg = variant === "body" ? FEED.body : FEED.hero
  const meta = await graphGet(instance, account, {
    path: `/me/messages/${encodeURIComponent(id)}/attachments?$select=id,name,contentType,size,isInline`,
    scopes: ["Mail.Read"],
  })
  if (meta.status !== STATUS.ready) return { status: meta.status, images: [] }

  const typeOf = (a) =>
    String(a.contentType ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase()

  const candidates = (meta.data.value ?? [])
    .filter(
      (a) =>
        a["@odata.type"] === "#microsoft.graph.fileAttachment" &&
        cfg.types.includes(typeOf(a)) &&
        typeof a.size === "number" &&
        a.size <= cfg.maxBytes &&
        a.size >= cfg.minBytes,
    )
    .sort((a, b) => Number(Boolean(b.isInline)) - Number(Boolean(a.isInline)) || b.size - a.size)
    .slice(0, cfg.limit)

  if (!candidates.length) return { status: STATUS.ready, images: [] }

  const budget = cfg.totalBytes ?? Infinity
  let spent = 0
  const affordable = candidates.filter((a) => {
    if (spent + a.size > budget) return false
    spent += a.size
    return true
  })

  const loaded = await Promise.all(
    affordable.map(async (a) => {
      const one = await graphGet(instance, account, {
        path: `/me/messages/${encodeURIComponent(id)}/attachments/${encodeURIComponent(a.id)}`,
        scopes: ["Mail.Read"],
      })
      if (one.status !== STATUS.ready || !one.data.contentBytes) return null
      return {
        id: a.id,
        name: a.name ?? "",
        contentId: String(one.data.contentId ?? "").replace(/^<|>$/g, ""),
        isInline: Boolean(one.data.isInline ?? a.isInline),
        size: a.size,
        contentType: typeOf(a),
        dataUrl: `data:${typeOf(a)};base64,${one.data.contentBytes}`,
      }
    }),
  )
  const images = loaded.filter(Boolean)
  if (variant === "hero") {
    await Promise.all(
      images.map(async (im) => {
        if (cfg.shrinkAbove && im.size > cfg.shrinkAbove)
          im.dataUrl = await shrinkDataUrl(im.dataUrl)
        im.ratio = await imageRatio(im.dataUrl)
      }),
    )
  }
  return { status: STATUS.ready, images }
}
