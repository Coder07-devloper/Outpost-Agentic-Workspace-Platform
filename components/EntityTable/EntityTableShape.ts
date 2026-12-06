import type { TLShape } from "tldraw";

export const ENTITY_TABLE_TYPE = "entity-table";
export const ENTITY_TABLE_HEADER_HEIGHT = 28;
export const ENTITY_TABLE_ROW_HEIGHT = 28;
export const TABLE_WIDTH = 280;

export type EntityRow = {
  id: string;
  name: string;
  dataType: string;
  isPK: boolean;
  isFK: boolean;
};

export type EntityTableProps = {
  w: number;
  h: number;
  tableName: string;
  rows: EntityRow[];
};

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    "entity-table": EntityTableProps;
  }
}

export type EntityTableShape = TLShape<typeof ENTITY_TABLE_TYPE>;

export function getTableHeight(rowCount: number) {
  return (
    ENTITY_TABLE_HEADER_HEIGHT +
    Math.max(1, rowCount) * ENTITY_TABLE_ROW_HEIGHT
  );
}

export function newRow(row: Partial<EntityRow> = {}): EntityRow {
  return {
    id: crypto.randomUUID(),
    name: "",
    dataType: "text",
    isPK: false,
    isFK: false,
    ...row,
  };
}

export function rowAnchorY(rowIndex: number, rowCount: number) {
  const count = Math.max(1, Math.floor(rowCount));
  const index = Math.min(Math.max(0, Math.floor(rowIndex)), count - 1);
  return (
    (ENTITY_TABLE_HEADER_HEIGHT +
      index * ENTITY_TABLE_ROW_HEIGHT +
      ENTITY_TABLE_ROW_HEIGHT / 2) /
    getTableHeight(count)
  );
}
