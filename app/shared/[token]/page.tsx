import type { Metadata } from "next";
import type { Block } from "@blocknote/core";
import type { TLEditorSnapshot } from "tldraw";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { DocViewer } from "@/components/DocEditorLoader";
import { prisma } from "@/lib/prisma";
import { getEntitlements, workspaceOwnerId } from "@/lib/billing";
import { CanvasViewer } from "./_components/CanvasViewer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function SharedWorkspacePage({
  params,
}: PageProps<"/shared/[token]">) {
  const { token } = await params;
  const workspace = await prisma.workspace.findUnique({
    where: { shareToken: token },
    select: {
      name: true,
      clerkOrgId: true,
      creator: { select: { clerkId: true } },
      doc: { select: { content: true } },
      canvas: { select: { content: true } },
    },
  });

  if (!workspace) notFound();

  const { publicSharing } = await getEntitlements(workspaceOwnerId(workspace));
  if (!publicSharing) notFound();

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="Outpost home" className="shrink-0 transition-opacity hover:opacity-80">
            <Image
              src="/brand/mascot-dark.png"
              alt=""
              width={24}
              height={24}
              className="size-6"
            />
          </Link>
          <h1 className="truncate text-sm font-semibold">{workspace.name}</h1>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">
          View only
        </span>
      </header>

      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={25} minSize={20}>
          <DocViewer initialContent={workspace.doc?.content as Block[] | null} />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={75} minSize={20}>
          <CanvasViewer snapshot={workspace.canvas?.content as TLEditorSnapshot | null} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </main>
  );
}
