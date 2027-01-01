import { graphPostNoContent, STATUS } from "@/lib/graph"
import { formatDate } from "@/freight/lib/format"
import { MAIL_SEND_SCOPES, toBase64 } from "@/lib/sendFileMail"
import { alertCenterName, overspentLinks } from "@/lib/fixedCostsLink"

const MAIL_SEND_SHARED_SCOPES = [...MAIL_SEND_SCOPES, "Mail.Send.Shared"]


const INK = "#18181b"
const MUTED = "#71717a"
const LINE = "#e4e4e7"
const PAGE = "#f4f4f5"
const NEG = "#b42318"
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export const MASCOT_CID = "tyro-mascot"
const MASCOT_PATH = "/mail/tyro-working.png"
const MASCOT_W = 64
const MASCOT_H = 68

export async function loadMascotAttachment(appUrl) {
  try {
    const base = appUrl || (typeof window !== "undefined" ? window.location.origin : "")
    const res = await fetch(`${base}${MASCOT_PATH}`)
    if (!res.ok) return null
    const buf = await res.arrayBuffer()
    return {
      "@odata.type": "#microsoft.graph.fileAttachment",
      name: "tyro.png",
      contentType: "image/png",
      isInline: true,
      contentId: MASCOT_CID,
      contentBytes: toBase64(buf),
    }
  } catch {
    return null
  }
}

export function formatComputedAt(at, locale) {
  if (!at) return ""
  const time = new Intl.DateTimeFormat(locale || "tr", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at))
  return `${formatDate(at)} ${time}`
}

export function monthLabelOf(period, locale) {
  if (!period) return ""
  return new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
    new Date(`${period}-01T00:00:00`),
  )
}

export function buildAlertsMailHtml({
  items,
  period,
  computedAt,
  note,
  appUrl,
  withMascot = false,
  sentBy = "",
  scopeNote,
  ownerOf = () => [],
  locale,
  t,
}) {
  const nf = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  const month = monthLabelOf(period, locale)
  const total = items.reduce((s, a) => s + (a.overrunUsd || 0), 0)
  const out = []

  const up = (x) => String(x ?? "").toLocaleUpperCase(locale || "tr")

  const preheader = t("alerts.mail.preheader")
    .replace("{n}", String(items.length))
    .replace("{month}", month)

  out.push('<!doctype html><html lang="' + esc(locale || "tr") + '"><head><meta charset="utf-8">')
  out.push('<meta name="viewport" content="width=device-width,initial-scale=1">')
  out.push("</head>")
  out.push(
    '<body style="margin:0;padding:0;background:' +
      PAGE +
      ';font-family:' +
      FONT +
      ';-webkit-text-size-adjust:100%;">',
  )
  out.push(
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">' +
      esc(preheader) +
      "</div>",
  )
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' +
      PAGE +
      ';padding:24px 12px;"><tr><td align="center">',
  )
  out.push(
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background:#ffffff;border:1px solid ' +
      LINE +
      ';border-radius:14px;">',
  )

  out.push('<tr><td style="padding:24px 24px 4px 24px;">')
  out.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>')
  if (withMascot) {
    out.push(
      '<td valign="top" style="padding-right:14px;"><img src="cid:' +
        MASCOT_CID +
        '" width="' + MASCOT_W + '" height="' + MASCOT_H +
        '" alt="" style="display:block;border:0;outline:none;width:' +
        MASCOT_W + 'px;height:' + MASCOT_H + 'px;"></td>',
    )
  }
  out.push('<td valign="top">')
  out.push(
    '<div style="font-size:11px;font-weight:700;letter-spacing:.13em;color:' +
      INK +
      ';">' +
      esc("tyro Trade") +
      "</div>",
  )
  out.push(
    '<div style="margin-top:8px;font-size:20px;line-height:1.25;font-weight:600;color:' +
      INK +
      ';">' +
      esc(t("alerts.dialog.title").replace("{n}", String(items.length))) +
      "</div>",
  )
  out.push(
    '<div style="margin-top:6px;font-size:13px;line-height:1.5;color:' +
      MUTED +
      ';">' +
      esc(t("alerts.dialog.subtitle").replace("{month}", month)) +
      "</div>",
  )
  out.push("</td></tr></table>")
  out.push("</td></tr>")

  if (note && note.trim()) {
    out.push('<tr><td style="padding:16px 24px 0 24px;">')
    out.push(
      '<div style="padding:12px 14px;background:' +
        PAGE +
        ";border-radius:10px;font-size:13px;line-height:1.55;color:" +
        INK +
        ';">' +
        esc(note.trim()).replace(/\n/g, "<br>") +
        "</div>",
    )
    out.push("</td></tr>")
  }

  out.push('<tr><td style="padding:20px 24px 0 24px;">')
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>',
  )
  const cells = [
    [t("alerts.total.label"), nf.format(-total), NEG],
    [t("alerts.count.label"), String(items.length), INK],
    [t("alerts.period.label"), month, INK],
  ]
  cells.forEach(([label, value, color], i) => {
    out.push(
      '<td width="33%" valign="top" style="padding:0 ' +
        (i === 2 ? "0" : "12px") +
        " 0 " +
        (i === 0 ? "0" : "12px") +
        ";" +
        (i === 0 ? "" : "border-left:1px solid " + LINE + ";") +
        '">',
    )
    out.push(
      '<div style="font-size:10px;font-weight:700;letter-spacing:.13em;color:' +
        MUTED +
        ';">' +
        esc(up(label)) +
        "</div>",
    )
    out.push(
      '<div style="margin-top:6px;font-size:18px;font-weight:600;color:' +
        color +
        ';">' +
        esc(value) +
        "</div>",
    )
    out.push("</td>")
  })
  out.push("</tr></table>")
  out.push("</td></tr>")

  out.push('<tr><td style="padding:20px 24px 0 24px;">')
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">',
  )
  const heads = [
    [t("alerts.mail.col.center"), "left"],
    [t("fc.pnl.col.budgetMonth"), "right"],
    [t("fc.pnl.col.projected"), "right"],
    [t("fc.pnl.col.actual"), "right"],
    [t("fc.pnl.col.variance"), "right"],
  ]
  out.push("<tr>")
  heads.forEach(([label, align]) => {
    out.push(
      '<th align="' +
        align +
        '" style="padding:0 ' +
        (align === "left" ? "8px 8px 0" : "0 8px 8px") +
        ";font-size:10px;font-weight:700;letter-spacing:.1em;color:" +
        MUTED +
        ";border-bottom:1px solid " +
        LINE +
        ';">' +
        esc(up(label)) +
        "</th>",
    )
  })
  out.push("</tr>")

  items.forEach((a) => {
    const hasBudget = a.hasBudget ?? a.budgetUsd > 0
    const planned = a.plannedUsd ?? 0
    out.push("<tr>")
    out.push(
      '<td align="left" valign="top" style="padding:11px 8px 11px 0;font-size:13px;font-weight:600;color:' +
        INK +
        ";border-bottom:1px solid " +
        LINE +
        ';">' +
        esc(alertCenterName(a)),
    )
    const ownerNames = ownerOf(a.subject)
    if (ownerNames.length) {
      out.push(
        '<div style="margin-top:3px;font-size:11px;font-weight:600;color:' +
          MUTED +
          ';">' +
          esc(ownerNames.join(", ")) +
          "</div>",
      )
    }
    if (!hasBudget) {
      out.push(
        '<div style="margin-top:3px;font-size:11px;font-weight:500;color:' +
          MUTED +
          ';">' +
          esc(t("alerts.nobudget.badge")) +
          "</div>",
      )
    }
    out.push("</td>")
    const money = (v, empty) =>
      '<td align="right" valign="top" style="padding:11px 0 11px 8px;font-size:13px;color:' +
      (empty ? MUTED : INK) +
      ";border-bottom:1px solid " +
      LINE +
      ';white-space:nowrap;">' +
      esc(v) +
      "</td>"
    out.push(hasBudget ? money(nf.format(a.budgetUsd)) : money("—", true))
    out.push(planned !== 0 ? money(nf.format(planned)) : money("—", true))
    out.push(money(nf.format(a.actualUsd)))
    out.push(
      '<td align="right" valign="top" style="padding:11px 0 11px 8px;font-size:13px;font-weight:700;color:' +
        NEG +
        ";border-bottom:1px solid " +
        LINE +
        ';white-space:nowrap;">' +
        esc(nf.format(-(a.overrunUsd || 0))) +
        "</td>",
    )
    out.push("</tr>")
  })
  out.push("</table>")
  out.push("</td></tr>")

  if (appUrl) {
    out.push('<tr><td style="padding:20px 24px 0 24px;">')
    overspentLinks(items, period).forEach((l, i) => {
      out.push(
        '<a href="' +
          esc(appUrl) +
          esc(l.path) +
          '" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;font-size:13px;font-weight:600;text-decoration:none;border-radius:9px;' +
          (i === 0 ? "background:" + INK + ";color:#ffffff;" : "background:#ffffff;color:" + INK + ";border:1px solid #d4d4d4;padding:9px 15px;") +
          '">' +
          esc(t(l.labelKey)) +
          "</a>",
      )
    })
    out.push("</td></tr>")
  }

  out.push(
    '<tr><td style="padding:20px 24px 24px 24px;"><div style="border-top:1px solid ' +
      LINE +
      ';padding-top:14px;font-size:11px;line-height:1.7;color:' +
      MUTED +
      ';">',
  )
  out.push(
    esc(
      [
        t("alerts.mail.formula"),
        scopeNote ?? t("alerts.mail.scopeNote"),
        sentBy ? t("alerts.mail.sentBy").replace("{name}", sentBy) : "",
        computedAt ? t("alerts.computedAt").replace("{ts}", computedAt) : "",
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  )
  out.push("</div></td></tr>")

  out.push("</table></td></tr></table></body></html>")
  return out.join("")
}

export function defaultAlertsSubject({ items, period, locale, t }) {
  return t("alerts.mail.subjectDefault")
    .replace("{month}", monthLabelOf(period, locale))
    .replace("{n}", String(items.length))
}

export async function sendAlertsMail(
  instance,
  account,
  { to, cc, subject, html, attachments, from },
) {
  const toList = (to || []).filter((p) => p.address)
  if (toList.length === 0) return { ok: false, reason: "no-recipient" }

  const shared = Boolean(from)
  const res = await graphPostNoContent(instance, account, {
    path: shared ? `/users/${encodeURIComponent(from)}/sendMail` : "/me/sendMail",
    scopes: shared ? MAIL_SEND_SHARED_SCOPES : MAIL_SEND_SCOPES,
    body: {
      message: {
        subject,
        body: { contentType: "HTML", content: html },
        toRecipients: toList.map((p) => ({
          emailAddress: { address: p.address, name: p.name || undefined },
        })),
        ccRecipients: (cc || [])
          .filter((p) => p.address)
          .map((p) => ({ emailAddress: { address: p.address, name: p.name || undefined } })),
        ...(attachments?.length ? { attachments } : {}),
      },
      saveToSentItems: true,
    },
  })
  if (res.status === STATUS.ready) return { ok: true }
  return {
    ok: false,
    reason: res.status === STATUS.denied ? (shared ? "denied-shared" : "denied") : "send",
    detail: res.error ?? String(res.httpStatus ?? ""),
  }
}
