// İmzanın satırları: dile, gizlenene ve kişinin sırasına göre.
/** "A.Ş." tek başına alt satıra düşmez: dar yazı tipinde son iki sözcük birlikte iner */
const glue = (s) => s.replace(/ (?=A\.Ş\.$)/, "\u00a0")
/** Dile göre satırlar: [{ part, label, text, href }] gizli ve boş olanlar düşer, sıra kimlikten */
export function linesOf(i, { variant = "full" } = {}) {
  const en = i.lang === "en", both = i.lang === "both", role = en ? i.roleEn || i.role : both && i.roleEn ? `${i.role} / ${i.roleEn}` : i.role, tel = (t) => `tel:${t.replace(/[^\d+]/g, "")}`
  const all = {
    role: { text: role, label: en ? "Title" : "Unvan" }, company: { text: variant === "full" ? glue(i.legalName) : i.companyName, label: en ? "Company" : "Şirket" },
    phone: { text: i.phone, href: tel(i.phone), label: en ? "Mobile" : "Cep" }, office: { text: i.ext ? `${i.officePhone} / ${i.ext}` : i.officePhone, href: tel(i.officePhone), label: en ? "Office" : "Santral" },
    mail: { text: i.mail, href: `mailto:${i.mail}`, label: en ? "Email" : "E-posta" }, web: { text: i.web, href: `https://${i.web}`, label: "Web" },
    linkedin: { text: i.linkedin, href: `https://${i.linkedin}`, label: "LinkedIn" }, address: { text: i.address, label: en ? "Address" : "Adres" },
  }
  const keep = variant === "reply" ? ["role", "company", "phone"] : i.order
  return i.order.filter((k) => keep.includes(k) && !i.hidden.includes(k) && all[k]?.text).map((part) => ({ part, ...all[part] }))
}
