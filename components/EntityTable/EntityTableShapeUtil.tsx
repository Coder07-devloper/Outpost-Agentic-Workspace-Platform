import {
  BaseBoxShapeUtil,
  HTMLContainer,
  Rectangle2d,
  T,
  type TLShape,
  type TLResizeInfo,
} from "tldraw";
import { EntityTableComponent } from "./EntityTableComponent";
import {
  ENTITY_TABLE_DEFAULT_WIDTH,
  ENTITY_TABLE_HEADER_HEIGHT,
  ENTITY_TABLE_ROW_HEIGHT,
  ENTITY_TABLE_TYPE,
  entityTableHeight,
  type EntityTableProps,
} from "./types";

declare module "tldraw" {
  interface TLGlobalShapePropsMap {
    "entity-table": EntityTableProps;
  }
}

export type EntityTableShape = TLShape<typeof ENTITY_TABLE_TYPE>;

export class EntityTableShapeUtil extends BaseBoxShapeUtil<EntityTableShape> {
  static override type = ENTITY_TABLE_TYPE;
  static override props = {
    w: T.number,
    h: T.number,
    tableName: T.string,
    rows: T.arrayOf(
      T.object({
        id: T.string,
        name: T.string,
        dataType: T.string,
        isPK: T.boolean,
        isFK: T.boolean,
      }),
    ),
  };

  override canEdit() {
    return true;
  }

  override getDefaultProps(): EntityTableProps {
    const rows = [
      { id: "id", name: "id", dataType: "uuid", isPK: true, isFK: false },
      { id: "created-at", name: "created_at", dataType: "timestamptz", isPK: false, isFK: false },
    ];
    return {
      w: ENTITY_TABLE_DEFAULT_WIDTH,
      h: entityTableHeight(rows.length),
      tableName: "new_table",
      rows,
    };
  }

  override getGeometry(shape: EntityTableShape) {
    return new Rectangle2d({
      width: shape.props.w,
      height: entityTableHeight(shape.props.rows.length),
      isFilled: true,
    });
  }

  override component(shape: EntityTableShape) {
    return (
      <HTMLContainer style={{ pointerEvents: "auto" }}>
        <EntityTableComponent shape={shape} />
      </HTMLContainer>
    );
  }

  override getIndicatorPath(shape: EntityTableShape) {
    const path = new Path2D();
    path.roundRect(0, 0, shape.props.w, entityTableHeight(shape.props.rows.length), 12);
    return path;
  }

  override getHandleSnapGeometry(shape: EntityTableShape) {
    const rows = shape.props.rows;
    return {
      outline: this.getGeometry(shape),
      points: rows.flatMap((_, index) => {
        const y = ENTITY_TABLE_HEADER_HEIGHT + index * ENTITY_TABLE_ROW_HEIGHT + ENTITY_TABLE_ROW_HEIGHT / 2;
        return [{ x: 0, y }, { x: shape.props.w, y }];
      }),
    };
  }

  override canBind({ bindingType }: { bindingType: string }) {
    return bindingType === "arrow";
  }

  override onResize(shape: EntityTableShape, info: TLResizeInfo<EntityTableShape>) {
    const resized = super.onResize(shape, info);
    const rows = resized.props.rows ?? shape.props.rows;
    return {
      ...resized,
      y: info.initialShape.y,
      props: {
        ...shape.props,
        ...resized.props,
        h: entityTableHeight(rows.length),
      },
    };
  }
}
