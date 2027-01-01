import { useMemo, useState } from "react"
import { htmlDataUrl, printHtmlAttachment } from "@/lib/botFiles"
import { recordForm } from "@/features/selfservice/lib/recordForms"
import { formAllowed } from "@/lib/selfServiceStatus"
import { markLeaveFormSent } from "@/lib/leaveForms"
import { LazySignFormDialog } from "./LazySignFormDialog"
import { useExpenseOwner } from "./useExpenseOwner"

/**
 * Kaydın FORMU (`features/selfservice/lib/recordForms.js`) — sohbetteki izin ve masraf formunun
 * aynısı: izinde Yazdır + İmzala & Mail, masrafta Yazdır + Mail gönder. Avansın formu yok;
 * gönderilmemiş ve iptal edilmiş kayıtta da (`formAllowed`) `available` false. `dialog`: imza/mail
 * penceresi (açıkken), çağıran ağaca bir kez koyar.
 *
 * Başkası adına girilen masrafta (`record.owner`) formun kişi kutuları sahibin ve onun
 * yöneticisinin bilgisiyle basılır (`useExpenseOwner`); okunurken düğmeler bekler (`pending`).
 */
export function useRecordForm(record, person) {
  const [open, setOpen] = useState(false)
  const owner = useExpenseOwner(record?.kind === "expense" ? record.owner : null)
  const pending = owner.status === "loading"
  const who = owner.person ?? person
  const form = useMemo(() => recordForm(record, who), [record, who])
  const att = useMemo(
    () =>
      form
        ? { contentType: "text/html", name: form.name, contentUrl: htmlDataUrl(form.html) }
        : null,
    [form],
  )
  const available = Boolean(att) && formAllowed(record)
  const sign = record.kind === "leave"
  return {
    available,
    pending,
    sign,
    print: () => att && !pending && printHtmlAttachment(att),
    send: () => !pending && setOpen(true),
    dialog:
      open && att ? (
        <LazySignFormDialog
          att={att}
          name={att.name}
          sign={sign}
          sender={owner.person?.profile.name}
          onClose={() => setOpen(false)}
          // İzin formu gönderildi: Kadran'ın notu, çanın sorusu ve Planlama'nın önerisi kalkar.
          onSent={sign ? () => markLeaveFormSent(record.id) : undefined}
        />
      ) : null,
  }
}
