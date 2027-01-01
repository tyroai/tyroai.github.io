import { SelfServicePage } from "@/features/selfservice/SelfServicePage"
import { SelfServiceV2Provider } from "./SelfServiceV2Context"

export function SelfServiceV2Page({ via = "" }) {
  return (
    <SelfServiceV2Provider key={via} via={via}>
      <SelfServicePage {...(via ? { title: "selfService.v2.title" } : {})} />
    </SelfServiceV2Provider>
  )
}
