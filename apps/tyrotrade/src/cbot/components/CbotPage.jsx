import { Page, PageHeader } from "@/cbot/ui"

export function CbotPage({ eyebrow, title, hideTitle, subtitle, about, domain = "brand", actions, children, className }) {
  return (
    <Page domain={domain} className={className}>
      <PageHeader eyebrow={eyebrow} title={title} hideTitle={hideTitle} about={about ?? subtitle} actions={actions} />
      {children}
    </Page>
  )
}
