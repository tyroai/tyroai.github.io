import { call, oboAssertion } from "@/lib/leaveService"

/**
 * Temsilci ataması görevliden (ADR 0014): görevli kaydı F&O OData'ya yazar (Dataverse sanal tablosu
 * kaydın kimliğini üretemiyor). Devreden kişi görevlide kimlik belgesinden bulunur; buradan yalnız
 * temsilcinin adresi ve tarihler (`YYYY-AA-GG`) gider.
 */
export async function createDelegate(input: {
  delegate: string
  start: string
  end: string
}): Promise<void> {
  await call("delegate", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(input),
  })
}

/**
 * Atamayı kapatır (ERP'de Etkin = Hayır; kayıt silinmez). Görevli kaydı kendi hesabıyla okuyup
 * sahibinin oturumdaki kişi olduğunu denetler; yalnız etkin ve bitmemiş atama. Yazım kişi adına (OBO).
 */
export async function endDelegate(id: string): Promise<void> {
  const obo = await oboAssertion()
  await call("delegate-end", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify({ id }),
  })
}
