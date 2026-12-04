import type {
  GridColDef,
  GridColumnGroup,
  GridColumnGroupingModel,
  GridDensity,
  GridPinnedColumnFields,
  GridValidRowModel,
} from "../engine/types";

export const DENSITY_ROW_HEIGHT: Record<GridDensity, number> = {
  compact: 36,
  standard: 52,
  comfortable: 68,
};

export const DENSITY_HEADER_HEIGHT: Record<GridDensity, number> = {
  compact: 40,
  standard: 56,
  comfortable: 64,
};

export const CHECKBOX_COL_WIDTH = 50;
export const DETAIL_TOGGLE_COL_WIDTH = 44;

export interface ResolvedColumnLayout<
  R extends GridValidRowModel = GridValidRowModel,
> {
  colDef: GridColDef<R>;
  width: number;
  leftOffset: number;
  pinnedSide: "left" | "right" | null;
  stickyOffset: number;
}

export function resolveColumnLayouts<
  R extends GridValidRowModel = GridValidRowModel,
>(
  visibleColumns: readonly GridColDef<R>[],
  pinnedColumns: GridPinnedColumnFields,
  containerWidth: number,
  extraLeadingWidth = 0
): {
  layouts: ResolvedColumnLayout<R>[];
  totalWidth: number;
} {
  const leftSet = new Set(pinnedColumns.left ?? []);
  const rightSet = new Set(pinnedColumns.right ?? []);

  let fixedSum = extraLeadingWidth;
  let flexSum = 0;

  for (const col of visibleColumns) {
    if (col.flex && col.flex > 0 && !col.width) {
      flexSum += col.flex;
    } else {
      fixedSum += col.width ?? 120;
    }
  }

  const remaining = Math.max(0, containerWidth - fixedSum);

  const widths = visibleColumns.map((col) => {
    let w: number;
    if (col.flex && col.flex > 0 && !col.width && flexSum > 0) {
      w = Math.max(col.minWidth ?? 60, (remaining * col.flex) / flexSum);
    } else {
      w = col.width ?? 120;
    }
    if (col.minWidth !== undefined) w = Math.max(col.minWidth, w);
    if (col.maxWidth !== undefined) w = Math.min(col.maxWidth, w);
    return Math.round(w);
  });

  // Compute sticky left offsets
  let leftSticky = extraLeadingWidth;
  const stickyLeftMap = new Map<string, number>();
  for (let i = 0; i < visibleColumns.length; i++) {
    const f = visibleColumns[i].field;
    if (leftSet.has(f)) {
      stickyLeftMap.set(f, leftSticky);
      leftSticky += widths[i];
    }
  }

  // Compute sticky right offsets (reverse order)
  let rightSticky = 0;
  const stickyRightMap = new Map<string, number>();
  for (let i = visibleColumns.length - 1; i >= 0; i--) {
    const f = visibleColumns[i].field;
    if (rightSet.has(f)) {
      stickyRightMap.set(f, rightSticky);
      rightSticky += widths[i];
    }
  }

  let runningLeft = extraLeadingWidth;
  const layouts: ResolvedColumnLayout<R>[] = visibleColumns.map((col, i) => {
    const w = widths[i];
    const pinnedSide = leftSet.has(col.field)
      ? "left"
      : rightSet.has(col.field)
        ? "right"
        : null;
    const stickyOffset =
      pinnedSide === "left"
        ? (stickyLeftMap.get(col.field) ?? 0)
        : pinnedSide === "right"
          ? (stickyRightMap.get(col.field) ?? 0)
          : 0;

    const entry: ResolvedColumnLayout<R> = {
      colDef: col,
      width: w,
      leftOffset: runningLeft,
      pinnedSide,
      stickyOffset,
    };
    runningLeft += w;
    return entry;
  });

  return { layouts, totalWidth: runningLeft };
}

export interface HeaderGroupCell {
  key: string;
  headerName: string;
  width: number;
  headerAlign?: "left" | "right" | "center";
  isSpacer?: boolean;
}

/**
 * Flattens a single-level or top-level columnGroupingModel against ordered visible columns.
 */
export function buildColumnGroupHeaderRow<
  R extends GridValidRowModel = GridValidRowModel,
>(
  layouts: readonly ResolvedColumnLayout<R>[],
  groupingModel: GridColumnGroupingModel | undefined
): HeaderGroupCell[] | null {
  if (!groupingModel || groupingModel.length === 0) return null;

  const fieldToGroup = new Map<string, GridColumnGroup>();
  const registerGroup = (group: GridColumnGroup) => {
    for (const child of group.children) {
      if ("field" in child) {
        fieldToGroup.set(child.field, group);
      } else {
        registerGroup(child);
      }
    }
  };
  for (const g of groupingModel) registerGroup(g);

  const cells: HeaderGroupCell[] = [];
  for (const layout of layouts) {
    const grp = fieldToGroup.get(layout.colDef.field);
    const key = grp ? `grp:${grp.groupId}` : `spacer:${layout.colDef.field}`;
    const last = cells[cells.length - 1];
    if (last && last.key === key && grp) {
      last.width += layout.width;
    } else {
      cells.push({
        key,
        headerName: grp ? (grp.headerName ?? grp.groupId) : "",
        width: layout.width,
        headerAlign: grp?.headerAlign ?? "center",
        isSpacer: !grp,
      });
    }
  }
  return cells;
}
