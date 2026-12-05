export const ENTITY_TABLE_TYPE = "entity-table";

export const ENTITY_TABLE_HEADER_HEIGHT = 28;
export const ENTITY_TABLE_ROW_HEIGHT = 28;
export const ENTITY_TABLE_DEFAULT_WIDTH = 280;

export type EntityTableRow = {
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
  rows: EntityTableRow[];
};

export function entityTableHeight(rowCount: number) {
  return ENTITY_TABLE_HEADER_HEIGHT + Math.max(0, rowCount) * ENTITY_TABLE_ROW_HEIGHT;
}
