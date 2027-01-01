export const firstName = (name) =>
  String(name ?? "")
    .trim()
    .split(/\s+/)[0] ?? ""

export const teamsChat = (address, message) =>
  `https://teams.microsoft.com/l/chat/0/0?users=${[address].flat().filter(Boolean).map(encodeURIComponent).join(",")}${message ? `&message=${encodeURIComponent(message)}` : ""}`

export const celebrateMessage = (t, { kind, name, years }) =>
  t(`person.msg.${kind}`, { name, years: years ?? "" })

export const outlookMail = (address, subject, body) =>
  `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(address)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

export function waNumber(raw) {
  const text = String(raw ?? "").trim()
  const digits = text.replace(/\D/g, "")
  if (digits.length < 7) return null
  if (text.startsWith("+")) return digits
  if (digits.startsWith("00")) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith("0")) return `90${digits.slice(1)}`
  return digits
}

export const whatsApp = (phone, text) => {
  const n = waNumber(phone)
  return `https://wa.me/${n ?? ""}?text=${encodeURIComponent(text)}`
}
