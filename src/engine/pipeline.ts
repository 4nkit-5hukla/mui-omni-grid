import {
  BUILTIN_AGGREGATION_FUNCTIONS,
  getFilterOperatorsForColumn,
} from "./operators";
import type {
  GridAggregationFunction,
  GridAggregationModel,
  GridColDef,
  GridFilterModel,
  GridPaginationModel,
  GridPinnedRowsProp,
  GridRowGroupingModel,
  GridRowId,
  GridRowIdGetter,
  GridRowNode,
  GridSortModel,
  GridValidRowModel,
} from "./types";

export interface DataPipelineInput<
  R extends GridValidRowModel = GridValidRowModel,
> {
  rows: readonly R[];
  columns: readonly GridColDef<R>[];
  getRowId?: GridRowIdGetter<R>;
  filterModel?: GridFilterModel;
  sortModel?: GridSortModel;
  pagination?: boolean;
  paginationModel?: GridPaginationModel;
  sortingMode?: "client" | "server";
  filterMode?: "client" | "server";
  paginationMode?: "client" | "server";
  rowCount?: number;
  treeData?: boolean;
  getTreeDataPath?: (row: R) => string[];
  rowGroupingModel?: GridRowGroupingModel;
  aggregationModel?: GridAggregationModel;
  aggregationFunctions?: Record<string, GridAggregationFunction>;
  expandedRowIds?: Set<GridRowId>;
  defaultGroupingExpansionDepth?: number;
  pinnedRows?: GridPinnedRowsProp<R>;
}

export interface DataPipelineResult<
  R extends GridValidRowModel = GridValidRowModel,
> {
  pinnedTopNodes: GridRowNode<R>[];
  pinnedBottomNodes: GridRowNode<R>[];
  visibleRows: GridRowNode<R>[];
  filteredLeafRows: R[];
  totalRowCount: number;
  footerAggregations: Record<string, any>;
  rowLookup: Map<GridRowId, R>;
}

export function resolveRowId<R extends GridValidRowModel>(
  row: R,
  getRowId?: GridRowIdGetter<R>
): GridRowId {
  if (getRowId) return getRowId(row);
  if (row.id !== undefined && row.id !== null) return row.id;
  throw new Error(
    "mui-omni-grid: Each row must have an `id` property or provide a `getRowId` prop."
  );
}

export function getCellValue<R extends GridValidRowModel>(
  row: R,
  column: GridColDef<R>
): any {
  const raw = row[column.field];
  return column.valueGetter ? column.valueGetter(raw, row, column) : raw;
}

export function formatCellValue<R extends GridValidRowModel>(
  value: any,
  row: R,
  column: GridColDef<R>
): string {
  if (column.valueFormatter) {
    const formatted = column.valueFormatter(value, row, column);
    return formatted === undefined || formatted === null ? "" : String(formatted);
  }
  if (value === undefined || value === null) return "";
  if (value instanceof Date) return value.toLocaleDateString();
  return String(value);
}

function buildFilterPredicate<R extends GridValidRowModel>(
  filterModel: GridFilterModel | undefined,
  columns: readonly GridColDef<R>[]
): ((row: R) => boolean) | null {
  if (!filterModel) return null;

  const colMap = new Map<string, GridColDef<R>>();
  for (const col of columns) colMap.set(col.field, col);

  const itemPredicates: Array<(row: R) => boolean> = [];
  for (const item of filterModel.items ?? []) {
    const col = colMap.get(item.field);
    if (!col) continue;
    const operators = getFilterOperatorsForColumn(col);
    const op = operators.find((o) => o.value === item.operator) ?? operators[0];
    if (!op) continue;
    const fn = op.getApplyFilterFn(item, col);
    if (fn) {
      itemPredicates.push((row) => fn(getCellValue(row, col), row));
    }
  }

  const quickTokens = (filterModel.quickFilterValues ?? [])
    .map((v) => String(v).trim().toLowerCase())
    .filter(Boolean);

  if (itemPredicates.length === 0 && quickTokens.length === 0) return null;

  const logic = filterModel.logicOperator ?? "and";
  const quickLogic = filterModel.quickFilterLogicOperator ?? "and";

  return (row: R) => {
    if (itemPredicates.length > 0) {
      const matchItems =
        logic === "or"
          ? itemPredicates.some((p) => p(row))
          : itemPredicates.every((p) => p(row));
      if (!matchItems) return false;
    }

    if (quickTokens.length > 0) {
      const searchable = columns
        .filter((c) => c.filterable !== false)
        .map((c) => {
          const val = getCellValue(row, c);
          return formatCellValue(val, row, c).toLowerCase();
        })
        .join(" ");

      const matchQuick =
        quickLogic === "or"
          ? quickTokens.some((t) => searchable.includes(t))
          : quickTokens.every((t) => searchable.includes(t));
      if (!matchQuick) return false;
    }

    return true;
  };
}

function defaultCompare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function buildComparator<R extends GridValidRowModel>(
  sortModel: GridSortModel | undefined,
  columns: readonly GridColDef<R>[]
): ((a: R, b: R) => number) | null {
  if (!sortModel || sortModel.length === 0) return null;

  const activeSorts = sortModel.filter((s) => s.sort === "asc" || s.sort === "desc");
  if (activeSorts.length === 0) return null;

  const colMap = new Map<string, GridColDef<R>>();
  for (const col of columns) colMap.set(col.field, col);

  return (rowA: R, rowB: R) => {
    for (const item of activeSorts) {
      const col = colMap.get(item.field);
      if (!col) continue;
      const valA = getCellValue(rowA, col);
      const valB = getCellValue(rowB, col);
      const cmp = col.sortComparator
        ? col.sortComparator(valA, valB, rowA, rowB)
        : defaultCompare(valA, valB);
      if (cmp !== 0) {
        return item.sort === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  };
}

function computeAggregations<R extends GridValidRowModel>(
  rows: readonly R[],
  columns: readonly GridColDef<R>[],
  aggregationModel: GridAggregationModel | undefined,
  customFunctions: Record<string, GridAggregationFunction> | undefined
): Record<string, any> {
  if (!aggregationModel) return {};
  const registry = { ...BUILTIN_AGGREGATION_FUNCTIONS, ...customFunctions };
  const colMap = new Map<string, GridColDef<R>>();
  for (const col of columns) colMap.set(col.field, col);

  const result: Record<string, any> = {};
  for (const [field, fnName] of Object.entries(aggregationModel)) {
    const fn = registry[fnName];
    const col = colMap.get(field);
    if (!fn || !col) continue;
    const values = rows.map((r) => getCellValue(r, col));
    result[field] = fn.apply({ values, field });
  }
  return result;
}

function isNodeExpanded(
  id: GridRowId,
  depth: number,
  expandedRowIds?: Set<GridRowId>,
  defaultDepth = 0
): boolean {
  if (expandedRowIds && expandedRowIds.has(id)) return true;
  if (expandedRowIds && expandedRowIds.has(`__collapsed__:${id}`)) return false;
  return defaultDepth === -1 || depth < defaultDepth;
}

function buildRowGroupNodes<R extends GridValidRowModel>(
  rows: readonly R[],
  columns: readonly GridColDef<R>[],
  groupingModel: GridRowGroupingModel,
  getRowId: GridRowIdGetter<R> | undefined,
  aggregationModel: GridAggregationModel | undefined,
  aggregationFunctions: Record<string, GridAggregationFunction> | undefined,
  expandedRowIds: Set<GridRowId> | undefined,
  defaultDepth: number,
  comparator: ((a: R, b: R) => number) | null
): GridRowNode<R>[] {
  const colMap = new Map<string, GridColDef<R>>();
  for (const col of columns) colMap.set(col.field, col);

  const output: GridRowNode<R>[] = [];

  const recurse = (
    subset: R[],
    depth: number,
    parentId: GridRowId | null,
    keyPrefix: string
  ) => {
    if (depth >= groupingModel.length) {
      const sorted = comparator ? [...subset].sort(comparator) : subset;
      for (const row of sorted) {
        output.push({
          id: resolveRowId(row, getRowId),
          row,
          type: "leaf",
          depth,
          parentId,
        });
      }
      return;
    }

    const field = groupingModel[depth];
    const col = colMap.get(field);
    const buckets = new Map<string, R[]>();

    for (const row of subset) {
      const rawVal = col ? getCellValue(row, col) : row[field];
      const key =
        rawVal === undefined || rawVal === null || rawVal === ""
          ? "(Blank)"
          : String(rawVal);
      const list = buckets.get(key) ?? [];
      list.push(row);
      buckets.set(key, list);
    }

    for (const [groupKey, groupRows] of buckets.entries()) {
      const groupId = `${keyPrefix}group:${field}=${groupKey}`;
      const expanded = isNodeExpanded(groupId, depth, expandedRowIds, defaultDepth);
      const aggregatedValues = computeAggregations(
        groupRows,
        columns,
        aggregationModel,
        aggregationFunctions
      );

      output.push({
        id: groupId,
        row: { id: groupId, [field]: groupKey } as unknown as R,
        type: "group",
        depth,
        groupingKey: groupKey,
        groupingField: field,
        parentId,
        descendantCount: groupRows.length,
        isExpanded: expanded,
        aggregatedValues,
      });

      if (expanded) {
        recurse(groupRows, depth + 1, groupId, `${groupId}/`);
      }
    }
  };

  recurse([...rows], 0, null, "");
  return output;
}

function buildTreeDataNodes<R extends GridValidRowModel>(
  rows: readonly R[],
  columns: readonly GridColDef<R>[],
  getTreeDataPath: (row: R) => string[],
  getRowId: GridRowIdGetter<R> | undefined,
  aggregationModel: GridAggregationModel | undefined,
  aggregationFunctions: Record<string, GridAggregationFunction> | undefined,
  expandedRowIds: Set<GridRowId> | undefined,
  defaultDepth: number
): GridRowNode<R>[] {
  interface TreeNode {
    pathKey: string;
    segment: string;
    depth: number;
    row?: R;
    rowId?: GridRowId;
    children: TreeNode[];
  }

  const rootChildren: TreeNode[] = [];
  const nodeMap = new Map<string, TreeNode>();

  for (const row of rows) {
    const path = getTreeDataPath(row);
    let currentChildren = rootChildren;
    let accumPath = "";

    for (let i = 0; i < path.length; i++) {
      const segment = path[i];
      accumPath = accumPath ? `${accumPath}/${segment}` : segment;
      let existing = nodeMap.get(accumPath);
      if (!existing) {
        existing = {
          pathKey: accumPath,
          segment,
          depth: i,
          children: [],
        };
        nodeMap.set(accumPath, existing);
        currentChildren.push(existing);
      }
      if (i === path.length - 1) {
        existing.row = row;
        existing.rowId = resolveRowId(row, getRowId);
      }
      currentChildren = existing.children;
    }
  }

  const collectDescendantRows = (node: TreeNode): R[] => {
    const list: R[] = node.row ? [node.row] : [];
    for (const child of node.children) {
      list.push(...collectDescendantRows(child));
    }
    return list;
  };

  const output: GridRowNode<R>[] = [];
  const flatten = (nodes: TreeNode[], parentId: GridRowId | null) => {
    for (const node of nodes) {
      const id = node.rowId ?? `tree:${node.pathKey}`;
      const hasChildren = node.children.length > 0;
      const expanded = hasChildren
        ? isNodeExpanded(id, node.depth, expandedRowIds, defaultDepth)
        : false;

      const descendants = hasChildren ? collectDescendantRows(node) : [];
      const aggregatedValues =
        hasChildren && aggregationModel
          ? computeAggregations(
              descendants,
              columns,
              aggregationModel,
              aggregationFunctions
            )
          : undefined;

      output.push({
        id,
        row: node.row ?? ({ id } as unknown as R),
        type: hasChildren ? "group" : "leaf",
        depth: node.depth,
        groupingKey: node.segment,
        parentId,
        descendantCount: node.children.length,
        isExpanded: expanded,
        aggregatedValues,
      });

      if (hasChildren && expanded) {
        flatten(node.children, id);
      }
    }
  };

  flatten(rootChildren, null);
  return output;
}

/**
 * Pure Data Pipeline: transforms raw rows + columns + grid state into
 * pinned nodes, visible paginated nodes, and footer aggregations.
 */
export function computeGridRows<
  R extends GridValidRowModel = GridValidRowModel,
>(input: DataPipelineInput<R>): DataPipelineResult<R> {
  const {
    rows,
    columns,
    getRowId,
    filterModel,
    sortModel,
    pagination = false,
    paginationModel = { page: 0, pageSize: 100 },
    sortingMode = "client",
    filterMode = "client",
    paginationMode = "client",
    rowCount,
    treeData = false,
    getTreeDataPath,
    rowGroupingModel = [],
    aggregationModel,
    aggregationFunctions,
    expandedRowIds,
    defaultGroupingExpansionDepth = 0,
    pinnedRows,
  } = input;

  const rowLookup = new Map<GridRowId, R>();
  for (const r of rows) {
    rowLookup.set(resolveRowId(r, getRowId), r);
  }

  const pinnedTopNodes: GridRowNode<R>[] = (pinnedRows?.top ?? []).map((r) => {
    const id = resolveRowId(r, getRowId);
    rowLookup.set(id, r);
    return { id, row: r, type: "pinnedTop", depth: 0 };
  });

  const pinnedBottomNodes: GridRowNode<R>[] = (pinnedRows?.bottom ?? []).map(
    (r) => {
      const id = resolveRowId(r, getRowId);
      rowLookup.set(id, r);
      return { id, row: r, type: "pinnedBottom", depth: 0 };
    }
  );

  // 1. Filter
  const filterPredicate =
    filterMode === "client" ? buildFilterPredicate(filterModel, columns) : null;
  const filteredLeafRows = filterPredicate ? rows.filter(filterPredicate) : [...rows];

  // 2. Sort comparator
  const comparator =
    sortingMode === "client" ? buildComparator(sortModel, columns) : null;

  // 3. Tree Data / Row Grouping / Flat Leaf synthesis
  let allNodes: GridRowNode<R>[];

  if (treeData && getTreeDataPath) {
    const sorted = comparator
      ? [...filteredLeafRows].sort(comparator)
      : filteredLeafRows;
    allNodes = buildTreeDataNodes(
      sorted,
      columns,
      getTreeDataPath,
      getRowId,
      aggregationModel,
      aggregationFunctions,
      expandedRowIds,
      defaultGroupingExpansionDepth
    );
  } else if (rowGroupingModel.length > 0) {
    allNodes = buildRowGroupNodes(
      filteredLeafRows,
      columns,
      rowGroupingModel,
      getRowId,
      aggregationModel,
      aggregationFunctions,
      expandedRowIds,
      defaultGroupingExpansionDepth,
      comparator
    );
  } else {
    const sorted = comparator
      ? [...filteredLeafRows].sort(comparator)
      : filteredLeafRows;
    allNodes = sorted.map((row) => ({
      id: resolveRowId(row, getRowId),
      row,
      type: "leaf",
      depth: 0,
    }));
  }

  // 4. Footer Aggregations
  const footerAggregations = computeAggregations(
    filteredLeafRows,
    columns,
    aggregationModel,
    aggregationFunctions
  );

  // 5. Pagination
  const totalRowCount =
    paginationMode === "server" && rowCount !== undefined
      ? rowCount
      : allNodes.length;

  let visibleRows = allNodes;
  if (pagination && paginationMode === "client") {
    const start = paginationModel.page * paginationModel.pageSize;
    visibleRows = allNodes.slice(start, start + paginationModel.pageSize);
  }

  return {
    pinnedTopNodes,
    pinnedBottomNodes,
    visibleRows,
    filteredLeafRows,
    totalRowCount,
    footerAggregations,
    rowLookup,
  };
}
