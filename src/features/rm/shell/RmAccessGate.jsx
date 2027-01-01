import { AccessGate } from "@/components/common/AccessGate"
import { RM_APP } from "@/features/rm/lib/rmPolicy"
import { useRmText } from "../data/useRmText"

const KEYS = {
  title: "rm.gate.title",
  body: "rm.gate.body",
  unknownTitle: "rm.gate.unknownTitle",
  unknownBody: "rm.gate.unknownBody",
  request: "rm.gate.request",
  sent: "rm.gate.sent",
  back: "rm.nav.back",
  retry: "rm.action.retry",
}

/** Yetkisiz ya da yetkisi okunamayan kişinin gördüğü (`common/AccessGate`). */
export function RmAccessGate({ state, detail }) {
  const { rt } = useRmText()
  return <AccessGate app={RM_APP} state={state} detail={detail} text={(key) => rt(KEYS[key])} />
}
