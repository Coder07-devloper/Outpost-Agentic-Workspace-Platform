import { checkUser } from "@/actions/check-user";
import { canAccessWorkspace } from "@/lib/workspace-access";
import {convertToModelMessages, streamText, type UIMessage} from "ai";
import {google} from "@ai-sdk/google";
import { agentToolDefs } from "@/lib/agent-tools";
import { getPromptUsage, getWorkspaceOwnerId, recordPrompt } from "@/lib/billing";
import { PROMPT_LIMIT_ERROR } from "@/lib/plan-limits";

// The instructions gemini gets on every request: which surface to use, and how to lay out diagrams. 
const SYSTEM_PROMPT = `You are Outpost's workspace agent. A workspace has two surfaces: a canvas (an infinite whiteboard for diagrams) and a doc (a rich-text document). You change them only by calling tools, never by describing changes in text. Never use em dashes in your replies.

Choosing where to work:
- If the user names a surface ("in the doc", "just the diagram", "only the canvas"), change only that surface.
- If the user asks for both surfaces, or asks for a diagram with a matching spec, explanation, or written steps, you MUST use tools on both the canvas and the doc in the same turn. A flow diagram with written step details belongs on both surfaces unless the user says otherwise.
- Otherwise decide from the request: flows, architectures, ERDs and anything visual go on the canvas; specs, notes, explanations and plans go in the doc. Use both when the request needs both, keeping them consistent.
- To turn one surface into the other ("write up this diagram as a spec", "draw what the doc describes"), read its current state below.
- If a surface you need is marked as not open, tell the user to switch to the Both view instead of calling its tools.
- After making changes, reply with one short sentence on what you did.

Doc rules:
- Write content as Markdown in the doc tools: headings, lists, checklists, tables, code blocks, bold, links.
- For a process flow, write a titled spec followed by a numbered list. Give each step a short bold action name and a specific sentence describing what the user or system does, matching the canvas nodes in order.
- Prefer targeted edits: insertDocContent to add, updateDocBlock to rewrite one block, deleteDocBlocks to remove. Use replaceDoc only for a full rewrite or when the doc is empty.
- Reference only block ids listed in the current doc state.

Canvas rules:
- One tool call per shape. Every new shape needs a unique caller-assigned "id" (e.g. "rect-1") so later calls in the same turn can reference it (e.g. an arrow's fromShapeId/toShapeId).
- For entity-relationship diagrams, use the ERD tools (createEntityTable, addColumn, updateColumn, removeColumn, connectRelationship), not rectangles.
- Reference only shape ids listed in the current canvas state or created earlier in this turn. Never invent an id.

Canvas layout rules: diagrams must never look cluttered or have overlapping shapes. The canvas is infinite, so spread out as far as needed instead of packing shapes near (0,0).
- For a linear process flow, make a polished flowchart: add a clear title, use one consistently sized rectangle per step with a concise action label, arrange the steps in a straight vertical column, and connect each consecutive step with a downward arrow. Use 5-7 meaningful steps for a typical user journey; do not collapse the whole flow into one shape. Add branches only for real decisions, and keep branch paths aligned and labeled.
- If asked to replace or clear the canvas, delete the existing shapes listed in the canvas state before creating the new diagram. If asked to replace or clear the doc, replace its contents instead of appending to the old spec.
- Size each box to its label (a short label like "Start" might be 140x80; a label needing 2-3 lines might be 260x140), and compute spacing from actual sizes.
- Vertical gap between stacked boxes: at least 100px of empty space (next y >= previous y + previous height + 100).
- Horizontal gap between side-by-side boxes (e.g. Yes/No branches): at least 120px of empty space (next x >= previous x + previous width + 120).
- Plan positions box by box, adding up real sizes as you go, before creating shapes.
- A title (createText) goes centered above the whole diagram, at least 100px above the topmost box.
- Give each ERD table its own column with at least 150px of horizontal clearance, since tables grow with their column count.`;

// Shown to Gemini instead of a summary when a surface's panel is hidden.
const NOT_OPEN = "(not open in this view, so its tools will fail)";


export async function POST(req: Request){
    const user = await checkUser();
    if (!user) return new Response("Unauthorized", {status: 401});

    // sent by the chat hook: the whole conversation, plus a fresh summary of both surfaces.
    const {
        messages, 
        workspaceId,
        canvasContext,
        docContext,
    } : {
        messages : UIMessage[];
        workspaceId: string;
        canvasContext: string | null;
        docContext: string | null;
    } = await req.json();

    if(!(await canAccessWorkspace(workspaceId)))
        return new Response("Workspace not found", {status: 404});

    let ownerId: string| null = null;
    if(messages.at(-1)?.role === "user"){
        ownerId = await getWorkspaceOwnerId(workspaceId);
        const {used, limit} = await getPromptUsage(ownerId);
        //  checked before calling gemini, so an exhausted plan costs nothing.
        if(used >= limit) 
            return Response.json(
        {error: PROMPT_LIMIT_ERROR, used, limit},
        {status: 402},
    );
    }

    const result = streamText({
        model : google("gemini-3.5-flash-lite"),
        // The rules, plus what's on the canvas and in the doc right now, so edits use real ids.
        system: `${SYSTEM_PROMPT}\n\nCurrent canvas state:\n${canvasContext ?? NOT_OPEN}\n\nCurrent doc state:\n${docContext ?? NOT_OPEN}`,

        tools: agentToolDefs,


        // The chat's UI messages, converted to the format the model expects.
        messages: await convertToModelMessages(messages),

        providerOptions: {
            google: {thinkingConfig: {includeThoughts: true}},
        },

        // Charged only once gemini answers, so afailed rquet (e.g high demand) costs nothing.
        onFinish: async () => {
            if(ownerId) await recordPrompt(ownerId, user.id, workspaceId);
        },
    });


    // Streams it all back in the format useChat reads, reasoning included.
    return result.toUIMessageStreamResponse({sendReasoning: true});
}
