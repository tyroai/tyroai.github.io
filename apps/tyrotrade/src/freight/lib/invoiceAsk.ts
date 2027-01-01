import Invoice01Icon from "@hugeicons/core-free-icons/Invoice01Icon";
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus";
import type { ContextMenuItem } from "@/freight/components/common/CellContextMenu";

export function requestInvoiceImage({
  voucher,
  company,
  project,
  prompt,
}: {
  voucher: string;
  company?: string;
  project?: string;
  prompt: string;
}): void {
  const text = prompt
    .replace(/\{project\}:\s*/, project ? `${project}: ` : "")
    .replace("{voucher}", voucher)
    .replace(/\s*\(\{company\}\)/, company ? ` (${company})` : "")
    .replace("{company}", company ?? "");
  setPendingAsk({ question: text.trim(), agent: "tyro trader" });
  requestOpenChat();
}

export type InvoiceDocKind =
  | "salesOrder"
  | "salesInvoice"
  | "purchaseOrder"
  | "purchaseInvoice"
  | "expense"
  | "voucher";

const PROMPT_KEY: Record<InvoiceDocKind, string> = {
  salesOrder: "fc.ask.invoicePrompt.salesOrder",
  salesInvoice: "fc.ask.invoicePrompt.salesInvoice",
  purchaseOrder: "fc.ask.invoicePrompt.purchaseOrder",
  purchaseInvoice: "fc.ask.invoicePrompt.purchaseInvoice",
  expense: "fc.ask.invoicePrompt.expense",
  voucher: "fc.ask.invoicePrompt",
};

export function invoiceMenuItem({
  voucher,
  company,
  project,
  kind = "voucher",
  t,
}: {
  voucher: string | undefined;
  company: string | undefined;
  project?: string;
  kind?: InvoiceDocKind;
  t: (key: string) => string;
}): ContextMenuItem[] {
  if (!voucher) return [];
  return [
    {
      key: "invoice",
      label: t("fc.ask.menuInvoice"),
      icon: Invoice01Icon,
      separatorBefore: true,
      onSelect: () =>
        requestInvoiceImage({ voucher, company, project, prompt: t(PROMPT_KEY[kind]) }),
    },
  ];
}
