"use client";

import { Plus, Table2, Trash2 } from "lucide-react";
import { useEditor, useValue } from "tldraw";
import { useEffect, useState, type PointerEvent } from "react";
import {
  ENTITY_TABLE_HEADER_HEIGHT,
  ENTITY_TABLE_ROW_HEIGHT,
  getTableHeight,
  newRow,
  type EntityRow,
  type EntityTableShape,
  type EntityTableProps,
} from "./EntityTableShape";

function stopCanvasPointer(event: PointerEvent<HTMLElement>) {
  event.stopPropagation();
}

export function EntityTableComponent({
  shape,
  readOnly = false,
}: {
  shape: EntityTableShape;
  readOnly?: boolean;
}) {
  const editor = useEditor();
  const editorReadOnly = useValue(
    "entity-table-read-only",
    () => editor.getInstanceState().isReadonly,
    [editor],
  );
  const isReadOnly = readOnly || editorReadOnly;
  const [tableName, setTableName] = useState(shape.props.tableName);
  const [rows, setRows] = useState<EntityRow[]>(shape.props.rows);

  useEffect(() => {
    setTableName(shape.props.tableName);
  }, [shape.props.tableName]);

  useEffect(() => {
    setRows(shape.props.rows.map((row) => ({ ...row })));
  }, [shape.props.rows]);

  const updateShape = (nextProps: Partial<EntityTableProps>) => {
    const nextRows = nextProps.rows ?? shape.props.rows;
    editor.updateShape({
      id: shape.id,
      type: "entity-table",
      props: {
        ...nextProps,
        h: getTableHeight(nextRows.length),
      },
    });
  };

  const commitRows = (nextRows: EntityRow[]) => {
    setRows(nextRows);
    updateShape({ rows: nextRows });
  };

  const updateRow = (rowId: string, updates: Partial<EntityRow>) => {
    setRows((current) =>
      current.map((row) => (row.id === rowId ? { ...row, ...updates } : row)),
    );
  };

  const addRow = () =>
    commitRows([...rows, newRow({ name: `column_${rows.length + 1}` })]);

  const deleteRow = (rowId: string) =>
    commitRows(rows.filter((row) => row.id !== rowId));

  const toggleRowFlag = (rowId: string, flag: "isPK" | "isFK") => {
    commitRows(
      rows.map((row) =>
        row.id === rowId ? { ...row, [flag]: !row[flag] } : row,
      ),
    );
  };

  return (
    <div className="relative h-full w-full overflow-visible text-slate-100">
      <div className="h-full w-full overflow-hidden rounded-lg border border-amber-400/20 bg-[#10151d] shadow-xl shadow-black/30">
        <div
          className="flex items-center gap-1.5 border-b border-amber-300/15 bg-[#241b12] px-2"
          style={{ height: ENTITY_TABLE_HEADER_HEIGHT }}
        >
          <Table2 className="size-3 shrink-0 text-amber-400" aria-hidden="true" />
          <input
            aria-label="Table name"
            value={tableName}
            disabled={isReadOnly}
            onPointerDown={stopCanvasPointer}
            onChange={(event) => setTableName(event.target.value)}
            onBlur={() => updateShape({ tableName: tableName.trim() || "table" })}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="min-w-0 flex-1 rounded-sm border border-transparent bg-transparent px-1 font-mono text-[11px] font-semibold text-slate-100 outline-none focus:border-amber-400 focus:bg-[#0b1017]"
          />
        </div>

        {rows.map((row) => (
          <div
            key={row.id}
            className="group flex items-center gap-1 border-b border-white/[0.07] px-1.5 last:border-b-0"
            style={{ height: ENTITY_TABLE_ROW_HEIGHT }}
          >
            <input
              aria-label={`${row.name} column name`}
              value={row.name}
              disabled={isReadOnly}
              onPointerDown={stopCanvasPointer}
              onChange={(event) => updateRow(row.id, { name: event.target.value })}
              onBlur={() =>
                updateShape({
                  rows: rows.map((item) =>
                    item.id === row.id
                      ? { ...item, name: item.name.trim() || "column" }
                      : item,
                  ),
                })
              }
              className="min-w-0 flex-1 rounded-sm border border-transparent bg-transparent px-1 font-mono text-[10px] text-slate-100 outline-none focus:border-amber-400 focus:bg-[#0b1017]"
            />
            <input
              aria-label={`${row.name} data type`}
              value={row.dataType}
              disabled={isReadOnly}
              onPointerDown={stopCanvasPointer}
              onChange={(event) => updateRow(row.id, { dataType: event.target.value })}
              onBlur={() => updateShape({ rows })}
              className="w-[76px] min-w-0 rounded-sm border border-transparent bg-transparent px-1 text-right font-mono text-[9px] text-slate-400 outline-none focus:border-amber-400 focus:bg-[#0b1017] focus:text-slate-200"
            />
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                title="Toggle primary key"
                aria-label={`Toggle primary key for ${row.name}`}
                aria-pressed={row.isPK}
                disabled={isReadOnly}
                onPointerDown={stopCanvasPointer}
                onClick={() => toggleRowFlag(row.id, "isPK")}
                className={`rounded px-1 py-0.5 font-mono text-[8px] font-bold ${row.isPK ? "bg-amber-400/20 text-amber-300" : "text-slate-500 hover:bg-white/10 hover:text-slate-300"}`}
              >
                PK
              </button>
              <button
                type="button"
                title="Toggle foreign key"
                aria-label={`Toggle foreign key for ${row.name}`}
                aria-pressed={row.isFK}
                disabled={isReadOnly}
                onPointerDown={stopCanvasPointer}
                onClick={() => toggleRowFlag(row.id, "isFK")}
                className={`rounded px-1 py-0.5 font-mono text-[8px] font-bold ${row.isFK ? "bg-sky-400/15 text-sky-300" : "text-slate-500 hover:bg-white/10 hover:text-slate-300"}`}
              >
                FK
              </button>
              <button
                type="button"
                title="Delete column"
                aria-label={`Delete ${row.name} column`}
                disabled={isReadOnly}
                onPointerDown={stopCanvasPointer}
                onClick={() => deleteRow(row.id)}
                className="rounded p-0.5 text-slate-600 opacity-0 transition-opacity hover:bg-red-400/10 hover:text-red-300 focus:opacity-100 group-hover:opacity-100"
              >
                <Trash2 className="size-2.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={isReadOnly}
        onPointerDown={stopCanvasPointer}
        onClick={addRow}
        className="absolute left-0 top-[calc(100%+4px)] inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#10151d] px-1.5 py-0.5 font-mono text-[9px] text-slate-400 shadow hover:border-white/20 hover:text-slate-100"
      >
        <Plus className="size-2.5" aria-hidden="true" />
        Add column
      </button>
    </div>
  );
}
