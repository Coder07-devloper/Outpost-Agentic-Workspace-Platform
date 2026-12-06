"use client";

import { setWorkspaceSharing } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useWorkspaceEditors } from "@/components/WorkspaceEditorContext";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { UPGRADE_REASONS } from "@/lib/plan-limits";
import { Download, Link2, LoaderCircle, LockKeyhole, Share2, Copy, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WorkspaceShareDialog({
  workspaceId,
  initialShareToken,
  canShare,
  canExportPdf,
  showDoc,
  showCanvas,
}: {
  workspaceId: string;
  initialShareToken: string | null;
  canShare: boolean;
  canExportPdf: boolean;
  showDoc: boolean;
  showCanvas: boolean;
}) {
  const { docEditor, canvasEditor } = useWorkspaceEditors();
  const openUpgrade = useUpgradeDialog();
  const [open, setOpen] = useState(false);
  const [shareToken, setShareToken] = useState(initialShareToken);
  const [busy, setBusy] = useState<"sharing" | "doc" | "canvas" | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const shareUrl = shareToken
    ? `${origin}/shared/${shareToken}`
    : "";

  const openUpgradeAfterClose = (reason: typeof UPGRADE_REASONS.sharing | typeof UPGRADE_REASONS.pdfExport) => {
    setOpen(false);
    window.setTimeout(() => openUpgrade(reason), 0);
  };

  const changeSharing = async (enabled: boolean) => {
    if (enabled && !canShare) {
      openUpgradeAfterClose(UPGRADE_REASONS.sharing);
      return;
    }
    setBusy("sharing");
    setError(null);
    try {
      const result = await setWorkspaceSharing(workspaceId, enabled);
      if ("limit" in result) {
        openUpgradeAfterClose(UPGRADE_REASONS[result.limit]);
        return;
      }
      setShareToken(result.shareToken);
    } catch {
      setError("Could not update this workspace’s sharing settings.");
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the link. You can select and copy it instead.");
    }
  };

  const exportDoc = async () => {
    if (!docEditor) return;
    if (!canExportPdf) {
      openUpgradeAfterClose(UPGRADE_REASONS.pdfExport);
      return;
    }
    setBusy("doc");
    setError(null);
    try {
      const [{ PDFExporter, pdfDefaultSchemaMappings }, { pdf }] = await Promise.all([
        import("@blocknote/xl-pdf-exporter/react-pdf"),
        import("@react-pdf/renderer"),
      ]);
      const exporter = new PDFExporter(docEditor.schema, pdfDefaultSchemaMappings);
      const document = await exporter.toReactPDFDocument(docEditor.document);
      const blob = await pdf(document).toBlob();
      downloadBlob(blob, "workspace-doc.pdf");
    } catch {
      setError("Could not export the document PDF. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const exportCanvas = async () => {
    if (!canvasEditor) return;
    if (!canExportPdf) {
      openUpgradeAfterClose(UPGRADE_REASONS.pdfExport);
      return;
    }
    setBusy("canvas");
    setError(null);
    try {
      const [{ jsPDF }, image] = await Promise.all([
        import("jspdf"),
        canvasEditor.toImageDataUrl([], { format: "png", pixelRatio: 2 }),
      ]);
      const pageWidth = image.width * 0.75;
      const pageHeight = image.height * 0.75;
      const pdf = new jsPDF({
        orientation: pageWidth >= pageHeight ? "landscape" : "portrait",
        unit: "pt",
        format: [pageWidth, pageHeight],
      });
      pdf.addImage(image.url, "PNG", 0, 0, pageWidth, pageHeight);
      pdf.save("workspace-canvas.pdf");
    } catch {
      setError("Could not export the canvas PDF. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Share2 className="size-3.5" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share workspace</DialogTitle>
          <DialogDescription>
            Create a read-only link or export either workspace surface as a PDF.
          </DialogDescription>
        </DialogHeader>

        <section className="space-y-3 rounded-lg border border-white/10 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link2 className="size-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Public link</p>
                <p className="text-xs text-muted-foreground">Anyone with the link can view</p>
              </div>
            </div>
            {canShare || shareToken ? (
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={!!shareToken}
                  disabled={busy === "sharing"}
                  aria-label="Enable public read-only link"
                  onCheckedChange={changeSharing}
                />
                {!canShare && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Upgrade to enable public sharing"
                    title="Public links require an upgrade"
                    onClick={() => openUpgradeAfterClose(UPGRADE_REASONS.sharing)}
                  >
                    <LockKeyhole className="size-4" />
                  </Button>
                )}
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Upgrade to enable public sharing"
                title="Public links require an upgrade"
                onClick={() => openUpgradeAfterClose(UPGRADE_REASONS.sharing)}
              >
                <LockKeyhole className="size-4" />
              </Button>
            )}
          </div>

          {shareToken && (
            <div className="flex gap-2">
              <input
                readOnly
                aria-label="Public workspace link"
                value={shareUrl}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-md border border-white/10 bg-white/3 px-2.5 text-xs text-muted-foreground outline-none"
              />
              <Button variant="secondary" size="sm" onClick={copyLink}>
                <Copy className="size-3.5" />
                {copied ? "Copied" : "Copy"}
              </Button>
              {canShare ? (
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Reset public link"
                  title="Reset link"
                  disabled={busy === "sharing"}
                  onClick={() => changeSharing(true)}
                >
                  {busy === "sharing" ? <LoaderCircle className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Upgrade to reset public link"
                  title="Resetting links requires an upgrade"
                  onClick={() => openUpgradeAfterClose(UPGRADE_REASONS.sharing)}
                >
                  <LockKeyhole className="size-3.5" />
                </Button>
              )}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium">Export as PDF</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={!showDoc || !docEditor || busy !== null}
              onClick={exportDoc}
              title={!showDoc || !docEditor ? "Open the document panel to export it" : undefined}
            >
              {busy === "doc" ? <LoaderCircle className="animate-spin" /> : canExportPdf ? <Download /> : <LockKeyhole />}
              Document
            </Button>
            <Button
              variant="outline"
              disabled={!showCanvas || !canvasEditor || busy !== null}
              onClick={exportCanvas}
              title={!showCanvas || !canvasEditor ? "Open the canvas panel to export it" : undefined}
            >
              {busy === "canvas" ? <LoaderCircle className="animate-spin" /> : canExportPdf ? <Download /> : <LockKeyhole />}
              Canvas
            </Button>
          </div>
        </section>

        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
