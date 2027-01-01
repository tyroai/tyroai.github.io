import { toast } from "sonner"
import { FirstReplyToast } from "@/components/chat/FirstReplyToast"

export function showFirstReplyToast({ title, body, duration = 9000 }) {
  return toast.custom(() => <FirstReplyToast title={title} body={body} />, {
    position: "top-center",
    unstyled: true,
    duration,
    id: "first-reply",
  })
}
