"use client";

import { BlockNoteEditor } from "@blocknote/core";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { Editor } from "tldraw";
import {useChat} from "@ai-sdk/react";


type Editors = {canvasEditor: Editor | null; docEditor: BlockNoteEditor |null};
export function useWorkspaceAgentChat(workspaceId: string, editors: Editors){
   const [transport] = useState(
    () => new DefaultChatTransport({
        // Our route that calls Gemini.
        api: "/api/agent",
        body:()=>{
            return {
                workspaceId,
            };
        },
    })
   );


   //useChat (AI SDK): the messages, streaming and sending, in one hook.
   const chat = useChat({
    transport,
   });

   return chat;
}

export type WorkspaceAgentChat = ReturnType<typeof useWorkspaceAgentChat>