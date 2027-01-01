import { COMPANIES } from "@/data/hrValues"
import { displayCompanyName } from "@/lib/companyName"

export function CompanyValue({ code }) {
  const name = COMPANIES[String(code ?? "").toUpperCase()]
  return (
    <>
      <span className="font-medium tabular-nums">{code}</span>
      { }
      {name && (
        <span
          lang="tr"
          title={name}
          className="block text-[0.6875rem] leading-snug text-muted-foreground"
        >
          {displayCompanyName(name)}
        </span>
      )}
    </>
  )
}
