import * as React from "react";
import { useMsal } from "@azure/msal-react";
import { HugeiconsIcon } from "@hugeicons/react";
import FileUploadIcon from "@hugeicons/core-free-icons/FileUploadIcon";
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import { ArcSpinner } from "@/components/common/ArcSpinner";
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { graphGet, graphGetBinary, STATUS } from "@/lib/graph";
import { FILES_SCOPES } from "@/hooks/useDriveItems";
import { getDateNameLocale } from "@/lib/numberLocale";
import { showResultToast } from "@/lib/refreshToast";
import { useLocale } from "@/hooks/useLocale";
import { listImports, type ImportRecord } from "@/freight/lib/pnl/pnlImportClient";
import {
  PnlImportError,
  applyPnlImport,
  hasChanges,
  preparePnlImport,
  type ImportStage,
  type PreparedImport,
} from "@/freight/lib/pnl/pnlImportRun";
import { PnlImportPreview } from "./PnlImportPreview";

/**
 * "İçe aktar" penceresinin gövdesi. Akış: dosya seç (bilgisayardan ya da SharePoint bağlantısıyla)
 * → tarayıcıda hesapla → önizleme → onay. Onaydan önce Dataverse'e HİÇBİR ŞEY yazılmaz.
 */

type Phase =
  | { kind: "idle" }
  | { kind: "running"; stage: ImportStage }
  | { kind: "preview"; prep: PreparedImport }
  | { kind: "applying"; prep: PreparedImport; stage: ImportStage }
  | { kind: "error"; message: string; log: string };

/** Graph'ın paylaşım kimliği: "u!" + bağlantının base64url hâli. */
function shareId(link: string): string {
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(link.trim())));
  return `u!${b64.replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-")}`;
}

export function PnlImportPanel({ onDone }: { onDone: () => void }) {
  const { t } = useLocale();
  const { instance } = useMsal();
  const [phase, setPhase] = React.useState<Phase>({ kind: "idle" });
  const [link, setLink] = React.useState("");
  const [recent, setRecent] = React.useState<ImportRecord[] | null>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);
  const alive = React.useRef(true);

  React.useEffect(() => {
    alive.current = true;
    listImports().then((r) => alive.current && setRecent(r.slice(0, 5)), () => alive.current && setRecent([]));
    return () => {
      alive.current = false;
    };
  }, []);

  const fail = (e: unknown) => {
    if (!alive.current) return;
    const raw = e instanceof Error ? e.message : String(e);
    const message = raw === "unknown-file" ? t("pnl.import.error.unknownFile") : raw;
    setPhase({ kind: "error", message, log: e instanceof PnlImportError ? e.log : "" });
  };

  const start = async (file: { name: string; bytes: ArrayBuffer }) => {
    setPhase({ kind: "running", stage: "python" });
    try {
      const prep = await preparePnlImport(file, (stage) => alive.current && setPhase({ kind: "running", stage }));
      if (alive.current) setPhase({ kind: "preview", prep });
    } catch (e) {
      fail(e);
    }
  };

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) await start({ name: f.name, bytes: await f.arrayBuffer() });
  };

  const fetchLink = async () => {
    const account = instance.getActiveAccount();
    const id = shareId(link);
    setPhase({ kind: "running", stage: "python" });
    const meta = await graphGet(instance, account, { path: `/shares/${id}/driveItem?$select=name`, scopes: FILES_SCOPES });
    const body = meta.status === STATUS.ready
      ? await graphGetBinary(instance, account, { path: `/shares/${id}/driveItem/content`, scopes: FILES_SCOPES })
      : meta;
    if (meta.status !== STATUS.ready || body.status !== STATUS.ready || !body.data) {
      fail(new Error(t("pnl.import.linkError")));
      return;
    }
    await start({ name: String((meta.data as { name?: string }).name ?? ""), bytes: body.data as ArrayBuffer });
  };

  const apply = async (prep: PreparedImport) => {
    setPhase({ kind: "applying", prep, stage: "save" });
    try {
      await applyPnlImport(prep, (stage) => alive.current && setPhase({ kind: "applying", prep, stage }));
      showResultToast({ state: "success", title: t("pnl.import.toast.ok"), detail: prep.name });
      onDone();
    } catch (e) {
      showResultToast({ state: "error", title: t("pnl.import.toast.err"), detail: e instanceof Error ? e.message : String(e) });
      fail(e);
    }
  };

  const dateFmt = new Intl.DateTimeFormat(getDateNameLocale(), {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  return (
    <>
      <DialogHeader className="">
        <DialogTitle className="text-[0.9375rem]">{t("pnl.import.title")}</DialogTitle>
        <DialogDescription className="text-[0.75rem] leading-relaxed">{t("pnl.import.lead")}</DialogDescription>
      </DialogHeader>

      {(phase.kind === "idle" || phase.kind === "error") && (
        <div className="flex flex-col gap-2.5">
          <input ref={fileInput} type="file" accept=".xlsx,.csv" className="hidden" onChange={pickFile} />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-foreground text-[0.8125rem] font-semibold text-background outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <HugeiconsIcon icon={FileUploadIcon} size={16} strokeWidth={2} />
            {t("pnl.import.pickFile")}
          </button>
          <label className="text-[0.75rem] text-muted-foreground" htmlFor="pnl-import-link">
            {t("pnl.import.orLink")}
          </label>
          <div className="flex gap-2">
            <input
              id="pnl-import-link"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…sharepoint.com/…"
              className="no-ios-zoom h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-[0.8125rem] outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            />
            <button
              type="button"
              disabled={!/^https:\/\/\S+$/.test(link.trim())}
              onClick={fetchLink}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-[0.8125rem] font-semibold outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-45"
            >
              <HugeiconsIcon icon={Link01Icon} size={15} strokeWidth={2} />
              {t("pnl.import.fetchLink")}
            </button>
          </div>
        </div>
      )}

      {phase.kind === "error" && (
        <div role="alert" className="flex flex-col gap-1.5 rounded-lg bg-pl-neg/[0.08] px-3 py-2.5">
          <p className="flex items-start gap-2 text-[0.8125rem] font-semibold text-foreground">
            <HugeiconsIcon icon={Alert02Icon} className="mt-0.5 size-4 shrink-0 text-pl-neg" strokeWidth={2} />
            {t("pnl.import.error.title")}
          </p>
          <p className="text-[0.75rem] leading-relaxed text-foreground/[0.78] [overflow-wrap:anywhere]">{phase.message}</p>
          {phase.log && (
            <details className="text-[0.6875rem] text-muted-foreground">
              <summary className="cursor-pointer">{t("pnl.import.log")}</summary>
              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap">{phase.log}</pre>
            </details>
          )}
        </div>
      )}

      {(phase.kind === "running" || phase.kind === "applying") && (
        <div aria-live="polite" className="flex items-center gap-2.5 rounded-lg bg-foreground/[0.04] px-3 py-3 text-[0.8125rem]">
          <ArcSpinner className="size-4" />
          <span>{t(`pnl.import.stage.${phase.stage}`)}</span>
        </div>
      )}

      {phase.kind === "preview" && (
        <PnlImportPreview
          prep={phase.prep}
          changed={hasChanges(phase.prep)}
          onApply={() => apply(phase.prep)}
          onCancel={() => setPhase({ kind: "idle" })}
        />
      )}

      {phase.kind === "idle" && recent && recent.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-border pt-3">
          <p className="text-[0.6875rem] font-semibold text-muted-foreground">{t("pnl.import.recent")}</p>
          {recent.map((r) => (
            <p key={r.id} className="flex items-baseline justify-between gap-3 text-[0.75rem]">
              <span className="min-w-0 truncate text-foreground/[0.78]" title={r.name}>
                {r.name}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {[r.createdBy, r.createdOn ? dateFmt.format(new Date(r.createdOn)) : ""].filter(Boolean).join(" · ")}
              </span>
            </p>
          ))}
        </div>
      )}
    </>
  );
}
