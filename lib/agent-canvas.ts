import { EntityTableShape } from "@/components/EntityTable/EntityTableComponent";
import { 
    createShapeId,
    toRichText,
    type Editor,
    type TLShape,
    type TLShapeId,
    type TLShapePartial,
    type VecModel,
 } from "tldraw";
import { fail, normalizeModelText, ok } from "./agent-tools";


export type ShapeIdMap = Map<string, TLShapeId>;

//Compact state snt with every request, so the model only references shapes that exist.
//One line per shape, e.g. - id : shape:abc, type: geo, position: (120, 80), label: "Login".

export function summarizeCanvas(editor: Editor){
    const shapes = editor.getCurrentPageShapes();
    if(shapes.length === 0) return "(empty canvas)";
    return shapes.map(summarizeShape).join("\n"); 
}

// One shape as one line of text. Tables also their columns, so  Gemini can edit them.
function summarizeShape(shape:TLShape){
    const base = `-id: ${shape.id}, type: ${shape.type}, position:(${Math.round(shape.x)}, ${Math.round(shape.y)})`;
    if(shape.type === "entity-table"){
        const {tableName, rows} = (shape as EntityTableShape).props;
        const columns = rows.map(
            (r) =>
                `${r.name} : ${r.dataType}${r.isPK ? "PK" : ""}${r.isFK ? "FK" : ""}`, 
        );

        return `${base}, table: "${tableName}", columns: [${columns.join(",")}]`;
    }

    const text = "richText" in shape.props ? plainText(shape.props.richText) : "";

    return text ? `${base}, label: "${text}"` : base;
}

// tldraw's richText is a small ProseMirror JSON doc; the agent only needs its text.

function plainText(node: unknown): string{
    if(typeof node !== "object" || node === null) return "";
    const {text, content} = node as {text?: string; content?: unknown[]};
    return [text ?? "", ...(content ?? []). map(plainText)].filter(Boolean).join("");

}

const richText = (text:string) => toRichText(normalizeModelText(text));

// The real tldraw id for a new shape: reuse the one already mapped to Geminis id, or make one.
function resolveNewId(idMap: ShapeIdMap, callerId: string){
    const id  = idMap.get(callerId) ?? createShapeId();
    idMap.set(callerId, id);
    return id;
}

// Finds a shape by Gemini's ("rect-1") or by a real tldraw id from the summary.

function lookupShape(editor: Editor, idMap: ShapeIdMap, id: string){
    return editor.getShape(idMap.get(id) ?? (id as TLShapeId));
}

// Where an arrow should attach on a table: the vertical center of the named column's row.
// Anchors are the fractions of the shape's size: {x: 0.5, y: 0.5} is the center.

function rowAnchor(table: EntityTableShape, columnName: string): VecModel{
        const index = table.props.rows.findIndex((r) => r.name === columnName);
        return {x: 0.5, y: index === -1 ? 0.5 : rowAnchorY(index, table.props.rows.length)};

}

// Draw an arrow between two shapes and binds both ends to hem, so the arrow follows the
//  shapes when they move. An anchor pins an endto a spot (like a table row); otherwise the center.

function createArrowBetween(
    editor: Editor,
    arrowId: TLShapeId, 
    from: {id: TLShapeId; anchor?: VecModel},
    to: {id: TLShapeId; anchor?: VecModel},
    label?: string
){
    const fromBounds = editor.getShapePageBounds(from.id);
    const toBounds  = editor.getShapePageBounds(to.id);
    if(!fromBounds || !toBounds) return fail("Could not resolve shape bounds");

    // 1. The arrow itself, drawn from the enter of onne shaape to the center of the other.

    editor.createShape({
        id: arrowId,
        type: "arrow",
        props:{
            // Plain {x, y}: tldraw records can't hold class instances like the Vec that centers return.
            start : {x: fromBounds.center.x, y: fromBounds.center.y},
            end : {x: toBounds.center.x, y: toBounds.center.y},
            ...(label && {richText: richText(label)}),
        },
    });

    // 2. A binding for each end: what attachs that end to its shape.
    for(const [terminal, end] of [
        ["start", from],
        ["end", to],
    ] as const){
        editor.createBinding({
            type: "arrow",
            fromId: arrowId,
            toId: end.id,
            props:{
                terminal,
                normalizedAnchor: end.anchor ?? {x: 0.5, y: 0.5},
                //isPrecise: stick to the exact anchor, instead of tldraw picking the closest edge.
                isPrecise: !!end.anchor,
                isExact: false,
            },
        });
    }

    return ok();
}