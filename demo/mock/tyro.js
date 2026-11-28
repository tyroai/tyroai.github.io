// Sahte "tyro görevlisi" (`/api/tyro/<op>`): katalog, yetki satırım, taleplerim, talep, yönetici isteği,
// sohbet dosyası ve RM belgeleri. Kaynakta bu bir sunucu fonksiyonu; demoda tarayıcıda, Dataverse
// sahtesinin aynı verisinden cevaplanır.
import { ensure, handleDataverse } from "./dataverse.js"
import { json, parseBody, uid } from "./util.js"

const DV_HOST = "demo.crm4.dynamics.com"

/** Yönetici isteğini Dataverse sahtesine yönlendirir: `{ method, path, body, prefer }`. */
async function admin(req, input) {
  const url = new URL(`https://${DV_HOST}/api/data/v9.2${input?.path ?? "/"}`)
  const headers = new Headers(input?.prefer ? { Prefer: input.prefer } : {})
  const res = await handleDataverse({
    ...req,
    url,
    method: String(input?.method ?? "GET").toUpperCase(),
    headers,
    body: input?.body ? JSON.stringify(input.body) : null,
  })
  if (res.status === 204) return json({ ok: true })
  const body = await res.json().catch(() => ({ ok: true }))
  return json(body ?? { ok: true }, res.status === 201 ? 201 : res.status)
}

export async function handleTyro(req) {
  const { op, method, body, ctx } = req
  const dv = ensure(ctx)
  const input = parseBody(body)
  switch (op) {
    case "catalog":
      return json({ value: dv.catalog })
    case "me":
      return json({ row: dv.auth })
    case "my-requests":
      return json({ value: dv.requests.filter((r) => !r.tyro_iscompleted) })
    case "request": {
      const app = String(input?.app ?? "").trim()
      if (!app) return json({ error: "bad", reason: "request" }, 400)
      const open = dv.requests.find((r) => r.tyro_requestedapp === app && !r.tyro_iscompleted)
      if (open) return json({ created: false, row: open })
      const row = {
        tyro_requestappid: uid("req"),
        tyro_useremail: dv.auth.tyro_useremail,
        tyro_requestedapp: app,
        tyro_iscompleted: false,
        ...(input?.note ? { tyro_usernote: String(input.note) } : {}),
        createdon: new Date().toISOString(),
      }
      dv.requests.unshift(row)
      return json({ created: true, row }, 201)
    }
    case "admin":
      if (method !== "POST") return json({ error: "method" }, 405)
      if (dv.auth.tyro_isadmin !== true) return json({ error: "not-admin" }, 403)
      return admin(req, input)
    case "chat-file":
      return json({ id: uid("file"), name: String(input?.name ?? "dosya") }, 201)
    // RM belgeleri: demoda plan yok, kayıtlar oturum boyunca bellekte.
    case "rm-plan":
    case "rm-snapshots":
      return json({ value: (dv.rmDocs ?? []).filter((d) => d.tyro_kind === (op === "rm-plan" ? "plan" : "snapshot")) })
    case "rm-check":
      return json({ fresh: true })
    case "rm-doc":
      return json((dv.rmDocs ?? []).find((d) => d.tyro_rmdocid === req.url.searchParams.get("id")) ?? {})
    case "rm-write":
    case "rm-create":
    case "rm-snapshot": {
      dv.rmDocs ??= []
      const now = new Date().toISOString()
      if (op === "rm-write") {
        const doc = dv.rmDocs.find((d) => d.tyro_rmdocid === input?.id)
        if (doc) Object.assign(doc, { tyro_content: JSON.stringify(input?.doc ?? null), modifiedon: now })
        return json(doc ?? {})
      }
      const doc = {
        tyro_rmdocid: crypto.randomUUID(),
        tyro_name: op === "rm-create" ? "plan" : `snapshot ${now.slice(0, 16).replace("T", " ")}`,
        tyro_kind: op === "rm-create" ? "plan" : "snapshot",
        tyro_note: String(input?.note ?? ""),
        tyro_content: JSON.stringify(input?.doc ?? null),
        modifiedon: now,
      }
      dv.rmDocs.unshift(doc)
      return json(doc, 201)
    }
  }
  return json({ error: "unknown" }, 404)
}
