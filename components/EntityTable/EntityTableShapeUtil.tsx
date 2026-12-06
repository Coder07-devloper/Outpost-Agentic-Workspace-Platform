import {
  BaseBoxShapeUtil,
  HTMLContainer,
  Rectangle2d,
  T,
  type TLResizeInfo,
} from "tldraw";
import { EntityTableComponent } from "./EntityTableComponent";
import {
  ENTITY_TABLE_HEADER_HEIGHT,
  ENTITY_TABLE_ROW_HEIGHT,
  ENTITY_TABLE_TYPE,
  TABLE_WIDTH,
  getTableHeight,
  newRow,
  rowAnchorY,
  type EntityTableShape,
  type EntityTableProps,
} from "./EntityTableShape";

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
      newRow({ name: "id", dataType: "uuid", isPK: true }),
      newRow({ name: "created_at", dataType: "timestamptz" }),
    ];
    return {
      w: TABLE_WIDTH,
      h: getTableHeight(rows.length),
      tableName: "new_table",
      rows,
    };
  }

  override getGeometry(shape: EntityTableShape) {
    return new Rectangle2d({
      width: shape.props.w,
      height: getTableHeight(shape.props.rows.length),
      isFilled: true,
    });
  }

  override component(shape: EntityTableShape) {
    return (
      <HTMLContainer style={{ pointerEvents: "auto" }}>
        <EntityTableComponent
          shape={shape}
          readOnly={this.editor.getInstanceState().isReadonly}
        />
      </HTMLContainer>
    );
  }

  override toSvg(shape: EntityTableShape) {
    const { w, tableName, rows } = shape.props;
    const height = getTableHeight(rows.length);

    return (
      <g>
        <rect x={0} y={0} width={w} height={height} rx={9} fill="#10151d" stroke="#6b4b24" strokeWidth={1} />
        <path d={`M 9 0 H ${w - 9} Q ${w} 0 ${w} 9 V ${ENTITY_TABLE_HEADER_HEIGHT} H 0 V 9 Q 0 0 9 0 Z`} fill="#241b12" />
        <line x1={0} y1={ENTITY_TABLE_HEADER_HEIGHT} x2={w} y2={ENTITY_TABLE_HEADER_HEIGHT} stroke="#5b4327" strokeWidth={1} />
        <text x={9} y={18} fill="#f1f5f9" fontFamily="Geist Mono, monospace" fontSize={11} fontWeight={600}>
          {tableName}
        </text>
        {rows.map((row, index) => {
          const y = ENTITY_TABLE_HEADER_HEIGHT + index * ENTITY_TABLE_ROW_HEIGHT;
          return (
            <g key={row.id}>
              {index > 0 && <line x1={0} y1={y} x2={w} y2={y} stroke="#252b33" strokeWidth={1} />}
              <text x={8} y={y + 18} fill="#f1f5f9" fontFamily="Geist Mono, monospace" fontSize={10}>
                {row.name}
              </text>
              <text x={w - 58} y={y + 18} fill="#94a3b8" fontFamily="Geist Mono, monospace" fontSize={9}>
                {row.dataType}
              </text>
              {row.isPK && <text x={w - 17} y={y + 17} fill="#fbbf24" fontFamily="Geist Mono, monospace" fontSize={8} fontWeight={700}>PK</text>}
              {row.isFK && <text x={w - (row.isPK ? 37 : 17)} y={y + 17} fill="#7dd3fc" fontFamily="Geist Mono, monospace" fontSize={8} fontWeight={700}>FK</text>}
            </g>
          );
        })}
      </g>
    );
  }

  override getIndicatorPath(shape: EntityTableShape) {
    const path = new Path2D();
    path.roundRect(0, 0, shape.props.w, getTableHeight(shape.props.rows.length), 12);
    return path;
  }

  override getHandleSnapGeometry(shape: EntityTableShape) {
    const rows = shape.props.rows;
    return {
      outline: this.getGeometry(shape),
      points: rows.flatMap((_, index) => {
        const y = getTableHeight(rows.length) * rowAnchorY(index, rows.length);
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
        h: getTableHeight(rows.length),
      },
    };
  }
}
