"use client";

import { useRef } from "react";
import { Tldraw, type Editor, type TLEditorSnapshot } from "tldraw";
import { EntityTableShapeUtil } from "@/components/EntityTable/EntityTableShapeUtil";
import "tldraw/tldraw.css";

export function CanvasViewer({ snapshot }: { snapshot: TLEditorSnapshot | null }) {
  const savedSnapshot = useRef(snapshot);

  const handleMount = (editor: Editor) => {
    if (savedSnapshot.current) editor.loadSnapshot(savedSnapshot.current);
    editor.updateInstanceState({ isReadonly: true });
    requestAnimationFrame(() => editor.zoomToFit({ animation: { duration: 0 } }));
  };

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <Tldraw
        shapeUtils={[EntityTableShapeUtil]}
        onMount={handleMount}
        components={{
          Toolbar: null,
          StylePanel: null,
          PageMenu: null,
          MainMenu: null,
          NavigationPanel: null,
        }}
        colorScheme="dark"
      />
    </div>
  );
}
