"use client";

import type { Block } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { outpostDarkTheme } from "@/lib/blocknote-theme";
import "@blocknote/mantine/style.css";

export function DocViewer({ initialContent }: { initialContent: Block[] | null }) {
  const editor = useCreateBlockNote({
    initialContent: initialContent?.length ? initialContent : undefined,
  });

  return (
    <div className="h-full overflow-y-auto p-6">
      <BlockNoteView editor={editor} theme={outpostDarkTheme} editable={false} />
    </div>
  );
}
