import { Page, PageHeader } from "@/cbot/ui"

/** Sayfa kabuğu (eski ad korunur): başlık (üst satır + başlık + açıklama) + sağda eylemler + içerik. */
export function CbotPage({ eyebrow, title, subtitle, about, domain = "brand", actions, children, className }) {
  return (
    <Page domain={domain} className={className}>
      <PageHeader eyebrow={eyebrow} title={title} about={about ?? subtitle} actions={actions} />
      {children}
    </Page>
  )
}
