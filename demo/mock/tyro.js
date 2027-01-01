// Sahte "tyro görevlisi" (`/api/tyro/<op>`): katalog, yetki satırım, taleplerim, talep, yönetici isteği,
// sohbet dosyası ve RM belgeleri. Kaynakta bu bir sunucu fonksiyonu; demoda tarayıcıda, Dataverse
// sahtesinin aynı verisinden cevaplanır.
import { ensure, handleDataverse } from "./dataverse.js"
import { json, parseBody, uid } from "./util.js"
import { deleteErrors, readErrors, readSessions, writeError, writeSession } from "./appLogs.js"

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
  const query = req.url.searchParams
  const send = (out) => json(out.body, out.status)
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
    // Güvenlik: hata kaydı ve oturumlar
    case "errors":
      return send(readErrors(ctx, query))
    case "errors-delete":
      return send(deleteErrors(ctx, input))
    case "client-error":
      return send(writeError(ctx, input))
    case "sessions":
      return send(readSessions(ctx, query))
    case "session":
      return send(writeSession(ctx, input))
    // tyro Ticket raporu: üreteç yalnız sayfa sorunca iner; ay ay küçük bir gecikme (yükleme sahnesi görünsün).
    case "tibot-rows": {
      const [{ readTicketRows }] = await Promise.all([
        import("./ticketReport.js"),
        new Promise((done) => setTimeout(done, 160 + Math.random() * 220)),
      ])
      return send(readTicketRows(query))
    }
    case "chat-file":
      return json({ id: uid("file"), name: String(input?.name ?? "dosya") }, 201)
  }
  return json({ error: "unknown" }, 404)
}
