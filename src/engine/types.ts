import type React from "react";
import type { SxProps, Theme } from "@mui/material";
import type { OmniGridClasses } from "./classes";
import type { GridLocaleText } from "./localeText";
export type { GridLocaleText };

export type GridRowId = string | number;
export type GridValidRowModel = Record<string, any>;
export type GridRowModel<R extends GridValidRowModel = GridValidRowModel> = R;
export type GridRowIdGetter<R extends GridValidRowModel = GridValidRowModel> = (
  row: R
) => GridRowId;

export type GridColType =
  | "string"
  | "number"
  | "date"
  | "dateTime"
  | "boolean"
  | "singleSelect"
  | "actions"
  | "custom";

export type GridAlignment = "left" | "right" | "center";
export type GridColDisplay = "flex" | "block";
export type GridSortDirection = "asc" | "desc" | null | undefined;
export type GridDensity = "compact" | "standard" | "comfortable";
export type GridEditMode = "cell" | "row";
export type GridLogicOperator = "and" | "or";
export type GridPinnedPosition = "left" | "right";

export interface GridSortItem {
  field: string;
  sort: GridSortDirection;
}
export type GridSortModel = GridSortItem[];

export interface GridFilterItem {
  id?: string | number;
  field: string;
  operator: string;
  value?: any;
}

export interface GridFilterModel {
  items: GridFilterItem[];
  logicOperator?: GridLogicOperator;
  quickFilterValues?: any[];
  quickFilterLogicOperator?: GridLogicOperator;
}

export interface GridFilterOperator<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
> {
  label: string;
  value: string;
  requiresFilterValue?: boolean;
  getApplyFilterFn: (
    filterItem: GridFilterItem,
    column: GridColDef<R, V>
  ) => ((value: V, row: R) => boolean) | null;
}

export interface GridPaginationModel {
  page: number;
  pageSize: number;
}

export interface GridRowSelectionModel {
  type: "include" | "exclude";
  ids: Set<GridRowId>;
}
export type GridLegacyRowSelectionModel = GridRowId[];
export type GridCellSelectionModel = Record<GridRowId, Record<string, boolean>>;

export interface GridCellCoordinates {
  id: GridRowId;
  field: string;
}

export interface GridColumnVisibilityModel {
  [field: string]: boolean;
}

export interface GridPinnedColumnFields {
  left?: string[];
  right?: string[];
}

export interface GridPinnedRowsProp<
  R extends GridValidRowModel = GridValidRowModel,
> {
  top?: R[];
  bottom?: R[];
}

export type GridRowGroupingModel = string[];
export type GridAggregationModel = Record<string, string>;

export interface GridAggregationFunction<V = any, AV = any> {
  label?: string;
  apply: (params: { values: V[]; field: string }) => AV;
  valueFormatter?: (value: AV) => string;
}

export interface GridColumnGroup {
  groupId: string;
  headerName?: string;
  description?: string;
  headerAlign?: GridAlignment;
  children: Array<{ field: string } | GridColumnGroup>;
}
export type GridColumnGroupingModel = GridColumnGroup[];

export interface GridRowParams<
  R extends GridValidRowModel = GridValidRowModel,
> {
  id: GridRowId;
  row: R;
  columns: GridColDef<R>[];
}

export interface GridCellParams<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
  F = V,
> {
  id: GridRowId;
  field: string;
  value: V;
  formattedValue: F;
  row: R;
  colDef: GridColDef<R, V, F>;
  isEditable: boolean;
  hasFocus: boolean;
  tabIndex: 0 | -1;
}

export interface GridRenderCellParams<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
  F = V,
> extends GridCellParams<R, V, F> {
  api: GridApi;
}

export interface GridRenderEditCellParams<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
  F = V,
> extends GridRenderCellParams<R, V, F> {
  error?: boolean;
}

export interface GridColumnHeaderParams<
  R extends GridValidRowModel = GridValidRowModel,
> {
  field: string;
  colDef: GridColDef<R>;
}

export type GridValueOptions =
  | Array<string | number | { value: any; label: string }>
  | ((params: { row?: any; field: string }) => Array<
      string | number | { value: any; label: string }
    >);

export interface GridColDef<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
  F = any,
> {
  field: string;
  headerName?: string;
  description?: string;
  type?: GridColType;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  flex?: number;
  sortable?: boolean;
  filterable?: boolean;
  editable?: boolean;
  hideable?: boolean;
  pinnable?: boolean;
  groupable?: boolean;
  aggregable?: boolean;
  resizable?: boolean;
  disableColumnMenu?: boolean;
  disableReorder?: boolean;
  disableExport?: boolean;
  align?: GridAlignment;
  headerAlign?: GridAlignment;
  display?: GridColDisplay;
  valueGetter?: (value: V, row: R, column: GridColDef<R, V, F>) => any;
  valueFormatter?: (value: V, row: R, column: GridColDef<R, V, F>) => F;
  valueParser?: (value: any, row: R, column: GridColDef<R, V, F>) => V;
  valueSetter?: (value: V, row: R, column: GridColDef<R, V, F>) => R;
  valueOptions?: GridValueOptions;
  renderCell?: (params: GridRenderCellParams<R, V, F>) => React.ReactNode;
  renderEditCell?: (
    params: GridRenderEditCellParams<R, V, F>
  ) => React.ReactNode;
  renderHeader?: (params: GridColumnHeaderParams<R>) => React.ReactNode;
  getActions?: (params: GridRowParams<R>) => React.ReactNode[];
  sortComparator?: (v1: V, v2: V, row1: R, row2: R) => number;
  filterOperators?: GridFilterOperator<R, V>[];
  headerClassName?: string | ((params: GridColumnHeaderParams<R>) => string);
  cellClassName?: string | ((params: GridCellParams<R, V, F>) => string);
  colSpan?: number | ((value: V, row: R, column: GridColDef<R, V, F>) => number);
}

export interface GridCellProps<
  R extends GridValidRowModel = GridValidRowModel,
  V = any,
  F = V,
> {
  rowId: GridRowId;
  column: GridColDef<R, V, F>;
  row: R;
  field: string;
  width: number;
  colIndex: number;
  rowIndex?: number;
  value?: V;
  formattedValue?: F;
  align?: GridAlignment;
  isEditable?: boolean;
  hasFocus?: boolean;
  tabIndex?: 0 | -1;
  isSelected?: boolean;
  showRightBorder?: boolean;
  className?: string;
  style?: React.CSSProperties;
  sx?: SxProps<Theme>;
  children?: React.ReactNode;
  onMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void;
  onMouseEnter?: (event: React.MouseEvent<HTMLDivElement>) => void;
  onContextMenu?: (event: React.MouseEvent<HTMLDivElement>) => void;
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
  onDoubleClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
}

/** Internal/synthetic row node produced by the Data Pipeline. */
export interface GridRowNode<R extends GridValidRowModel = GridValidRowModel> {
  id: GridRowId;
  row: R;
  type: "leaf" | "group" | "pinnedTop" | "pinnedBottom";
  depth: number;
  groupingKey?: string;
  groupingField?: string;
  parentId?: GridRowId | null;
  childrenIds?: GridRowId[];
  descendantCount?: number;
  isExpanded?: boolean;
  aggregatedValues?: Record<string, any>;
}

export interface GridCsvExportOptions {
  fileName?: string;
  delimiter?: string;
  includeHeaders?: boolean;
  includeColumnGroupsHeaders?: boolean;
  allColumns?: boolean;
  fields?: string[];
  utf8WithBom?: boolean;
}

export interface GridExcelExportOptions {
  fileName?: string;
  sheetName?: string;
  includeHeaders?: boolean;
  allColumns?: boolean;
  fields?: string[];
}

export interface GridPrintExportOptions {
  hideToolbar?: boolean;
  hideFooter?: boolean;
  allColumns?: boolean;
}

export interface GridDataSourceGetRowsParams {
  paginationModel: GridPaginationModel;
  sortModel: GridSortModel;
  filterModel: GridFilterModel;
  groupKeys?: string[];
}

export interface GridDataSource<
  R extends GridValidRowModel = GridValidRowModel,
> {
  getRows: (params: GridDataSourceGetRowsParams) => Promise<{
    rows: R[];
    rowCount: number;
  }>;
}

export interface GridInitialState {
  sorting?: { sortModel?: GridSortModel };
  filter?: { filterModel?: GridFilterModel };
  pagination?: { paginationModel?: Partial<GridPaginationModel> };
  rowSelection?: { rowSelectionModel?: GridRowSelectionModel | GridRowId[] };
  columns?: {
    columnVisibilityModel?: GridColumnVisibilityModel;
    orderedFields?: string[];
    dimensions?: Record<string, { width: number }>;
  };
  pinnedColumns?: GridPinnedColumnFields;
  rowGrouping?: { model?: GridRowGroupingModel };
  aggregation?: { model?: GridAggregationModel };
  density?: GridDensity;
}

export interface GridApi {
  rootElementRef?: React.RefObject<HTMLDivElement | null>;
  getRow: <R extends GridValidRowModel = GridValidRowModel>(
    id: GridRowId
  ) => R | null;
  getAllRowIds: () => GridRowId[];
  getSelectedRows: () => Map<GridRowId, GridValidRowModel>;
  getVisibleColumns: () => GridColDef[];
  getAllColumns: () => GridColDef[];
  setSortModel: (model: GridSortModel) => void;
  setFilterModel: (model: GridFilterModel) => void;
  setQuickFilterValues: (values: any[]) => void;
  setPaginationModel: (model: GridPaginationModel) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  selectRow: (
    id: GridRowId,
    isSelected?: boolean,
    resetSelection?: boolean
  ) => void;
  selectRows: (
    ids: GridRowId[],
    isSelected?: boolean,
    resetSelection?: boolean
  ) => void;
  setRowSelectionModel: (model: GridRowSelectionModel | GridRowId[]) => void;
  setCellSelectionModel: (model: GridCellSelectionModel) => void;
  setColumnVisibility: (field: string, isVisible: boolean) => void;
  setColumnVisibilityModel: (model: GridColumnVisibilityModel) => void;
  setColumnWidth: (field: string, width: number) => void;
  setColumnOrder: (fields: string[]) => void;
  pinColumn: (field: string, side: GridPinnedPosition | null) => void;
  setPinnedColumns: (model: GridPinnedColumnFields) => void;
  setDensity: (density: GridDensity) => void;
  setRowGroupingModel: (model: GridRowGroupingModel) => void;
  setAggregationModel: (model: GridAggregationModel) => void;
  toggleRowExpansion: (id: GridRowId) => void;
  toggleDetailPanel: (id: GridRowId) => void;
  startCellEditMode: (params: { id: GridRowId; field: string }) => void;
  stopCellEditMode: (params: {
    id: GridRowId;
    field: string;
    ignoreModifications?: boolean;
  }) => void;
  setEditCellValue: (params: {
    id: GridRowId;
    field: string;
    value: any;
  }) => void;
  updateRows: (updates: Array<Partial<GridValidRowModel> & { id: GridRowId }>) => void;
  exportDataAsCsv: (options?: GridCsvExportOptions) => void;
  getDataAsCsv: (options?: GridCsvExportOptions) => string;
  exportDataAsExcel: (options?: GridExcelExportOptions) => void;
  exportDataAsPrint: (options?: GridPrintExportOptions) => void;
  copySelectedToClipboard: () => Promise<string>;
  scrollToIndexes: (params: { rowIndex?: number; colIndex?: number }) => void;
}

export type GridApiCommon = GridApi;
export type GridApiRef = React.MutableRefObject<GridApi | null>;

export interface GridColumnMenuItemProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  colDef: GridColDef<R>;
  pinnedSide?: GridPinnedPosition | null;
  sortDirection?: GridSortDirection;
  onPinColumn?: (field: string, side: GridPinnedPosition | null) => void;
  onShowFilterPanel?: (field: string) => void;
  onHideColumn?: (field: string) => void;
  onShowColumnsPanel?: () => void;
  onSortModelChange?: (model: GridSortModel) => void;
  rowGroupingModel?: GridRowGroupingModel;
  onRowGroupingModelChange?: (model: GridRowGroupingModel) => void;
  aggregationModel?: GridAggregationModel;
  onAggregationModelChange?: (model: GridAggregationModel) => void;
  localeText?: GridLocaleText;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface GridColumnMenuSlots {
  columnMenuPinningItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuFilterItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuColumnsItem?: React.ComponentType<any> | null;
  columnMenuHideItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuManageColumnsItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuSortItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuGroupingItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
  columnMenuAggregationItem?: React.ComponentType<GridColumnMenuItemProps<any>> | null;
}

export interface GridColumnMenuSlotProps {
  columnMenuPinningItem?: Record<string, any>;
  columnMenuFilterItem?: Record<string, any>;
  columnMenuColumnsItem?: Record<string, any>;
  columnMenuHideItem?: Record<string, any>;
  columnMenuManageColumnsItem?: Record<string, any>;
  columnMenuSortItem?: Record<string, any>;
  columnMenuGroupingItem?: Record<string, any>;
  columnMenuAggregationItem?: Record<string, any>;
}

export interface GridColumnMenuProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  open: boolean;
  anchorEl: HTMLElement | null;
  colDef: GridColDef<R> | null;
  onClose: () => void;
  pinnedColumns?: GridPinnedColumnFields;
  disableColumnPinning?: boolean;
  onPinColumn?: (field: string, side: GridPinnedPosition | null) => void;
  disableColumnFilter?: boolean;
  onShowFilterPanel?: (field: string) => void;
  onHideColumn?: (field: string) => void;
  disableColumnSelector?: boolean;
  onShowColumnsPanel?: () => void;
  sortModel?: GridSortModel;
  disableColumnSorting?: boolean;
  onSortModelChange?: (model: GridSortModel) => void;
  rowGroupingEnabled?: boolean;
  disableRowGrouping?: boolean;
  rowGroupingModel?: GridRowGroupingModel;
  onRowGroupingModelChange?: (model: GridRowGroupingModel) => void;
  aggregationEnabled?: boolean;
  disableAggregation?: boolean;
  aggregationModel?: GridAggregationModel;
  onAggregationModelChange?: (model: GridAggregationModel) => void;
  localeText?: GridLocaleText;
  slots?: GridColumnMenuSlots;
  slotProps?: GridColumnMenuSlotProps;
}

export interface GridSlotsComponent {
  cell?: React.ComponentType<GridCellProps<any>> | null;
  columnMenu?: React.ComponentType<GridColumnMenuProps<any>> | null;
  toolbar?: React.ComponentType<any> | null;
  footer?: React.ComponentType<any> | null;
  pagination?: React.ComponentType<any> | null;
  loadingOverlay?: React.ComponentType<any> | null;
  noRowsOverlay?: React.ComponentType<any> | null;
  noResultsOverlay?: React.ComponentType<any> | null;
  detailPanel?: React.ComponentType<any> | null;
}

export interface GridSlotProps {
  cell?: Record<string, any>;
  columnMenu?: Partial<GridColumnMenuProps<any>> & Record<string, any>;
  toolbar?: Record<string, any>;
  footer?: Record<string, any>;
  pagination?: Record<string, any>;
  loadingOverlay?: Record<string, any>;
  noRowsOverlay?: Record<string, any>;
  noResultsOverlay?: Record<string, any>;
  detailPanel?: Record<string, any>;
}

export interface OmniGridProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  // Core Data
  rows: readonly R[];
  columns: readonly GridColDef<R>[];
  getRowId?: GridRowIdGetter<R>;
  loading?: boolean;
  rowCount?: number;

  // Imperative API
  apiRef?: GridApiRef;

  // Layout & Sizing
  autoHeight?: boolean;
  rowHeight?: number;
  getRowHeight?: (params: { id: GridRowId; model: R }) => number | "auto" | null | undefined;
  columnHeaderHeight?: number;
  density?: GridDensity;
  onDensityChange?: (density: GridDensity) => void;
  showCellVerticalBorder?: boolean;
  showColumnVerticalBorder?: boolean;
  sx?: SxProps<Theme>;
  className?: string;
  classes?: Partial<OmniGridClasses>;
  style?: React.CSSProperties;

  // Initial State
  initialState?: GridInitialState;

  // Sorting
  sortingMode?: "client" | "server";
  sortModel?: GridSortModel;
  onSortModelChange?: (model: GridSortModel) => void;
  disableColumnSorting?: boolean;

  // Filtering
  filterMode?: "client" | "server";
  filterModel?: GridFilterModel;
  onFilterModelChange?: (model: GridFilterModel) => void;
  disableColumnFilter?: boolean;
  headerFilters?: boolean;

  // Pagination
  pagination?: boolean;
  paginationMode?: "client" | "server";
  paginationModel?: GridPaginationModel;
  onPaginationModelChange?: (model: GridPaginationModel) => void;
  pageSizeOptions?: number[];
  hideFooter?: boolean;
  hideFooterPagination?: boolean;
  hideFooterSelectedRowCount?: boolean;

  // Row Selection
  checkboxSelection?: boolean;
  disableRowSelectionOnClick?: boolean;
  isRowSelectable?: (params: GridRowParams<R>) => boolean;
  rowSelectionModel?: GridRowSelectionModel | GridRowId[];
  onRowSelectionModelChange?: (model: GridRowSelectionModel) => void;
  disableMultipleRowSelection?: boolean;

  // Cell Range Selection
  cellSelection?: boolean;
  cellSelectionModel?: GridCellSelectionModel;
  onCellSelectionModelChange?: (model: GridCellSelectionModel) => void;

  // Editing
  editMode?: GridEditMode;
  isCellEditable?: (params: GridCellParams<R>) => boolean;
  processRowUpdate?: (newRow: R, oldRow: R) => R | Promise<R>;
  onProcessRowUpdateError?: (error: any) => void;
  onCellEditStart?: (params: { id: GridRowId; field: string }) => void;
  onCellEditStop?: (params: { id: GridRowId; field: string }) => void;

  // Column Features
  columnVisibilityModel?: GridColumnVisibilityModel;
  onColumnVisibilityModelChange?: (model: GridColumnVisibilityModel) => void;
  pinnedColumns?: GridPinnedColumnFields;
  onPinnedColumnsChange?: (model: GridPinnedColumnFields) => void;
  disableColumnReorder?: boolean;
  disableColumnResize?: boolean;
  disableColumnPinning?: boolean;
  disableColumnSelector?: boolean;
  disableColumnMenu?: boolean;
  onColumnWidthChange?: (params: { colDef: GridColDef<R>; width: number }) => void;
  onColumnOrderChange?: (params: { field: string; targetIndex: number }) => void;

  // Column Grouping
  columnGroupingModel?: GridColumnGroupingModel;

  // Row Pinning
  pinnedRows?: GridPinnedRowsProp<R>;

  // Tree Data
  treeData?: boolean;
  getTreeDataPath?: (row: R) => string[];
  groupingColDef?: Partial<GridColDef<R>>;
  defaultGroupingExpansionDepth?: number;

  // Master-Detail
  getDetailPanelContent?: (params: GridRowParams<R>) => React.ReactNode;
  getDetailPanelHeight?: (params: GridRowParams<R>) => number | "auto";
  detailPanelExpandedRowIds?: GridRowId[];
  onDetailPanelExpandedRowIdsChange?: (ids: GridRowId[]) => void;

  // Row Grouping & Aggregation
  disableRowGrouping?: boolean;
  disableAggregation?: boolean;
  rowGroupingModel?: GridRowGroupingModel;
  onRowGroupingModelChange?: (model: GridRowGroupingModel) => void;
  aggregationModel?: GridAggregationModel;
  onAggregationModelChange?: (model: GridAggregationModel) => void;
  aggregationFunctions?: Record<string, GridAggregationFunction>;

  // Localization
  localeText?: Partial<GridLocaleText>;

  // Lazy Loading / Server Data Source
  dataSource?: GridDataSource<R>;
  onDataSourceError?: (error: any) => void;

  // Clipboard & Context Menu
  clipboardCopyCellDelimiter?: string;
  onClipboardCopy?: (data: string) => void;
  onClipboardPasteStart?: () => void;
  onClipboardPasteEnd?: () => void;

  // Virtualization
  disableVirtualization?: boolean;
  rowBufferPx?: number;
  columnBufferPx?: number;

  // Slots & Toolbar
  slots?: GridSlotsComponent;
  slotProps?: GridSlotProps;
  showToolbar?: boolean;

  // Row / Cell Events
  onRowClick?: (params: GridRowParams<R>, event: React.MouseEvent) => void;
  onRowDoubleClick?: (params: GridRowParams<R>, event: React.MouseEvent) => void;
  onCellClick?: (params: GridCellParams<R>, event: React.MouseEvent) => void;
  onCellDoubleClick?: (params: GridCellParams<R>, event: React.MouseEvent) => void;
  getRowClassName?: (params: GridRowParams<R>) => string;
  getCellClassName?: (params: GridCellParams<R>) => string;
}

export type GridStyleOverrideValue<Theme = unknown> =
  | Record<string, any>
  | ((props: {
      theme: Theme;
      ownerState: OmniGridProps<any> & Record<string, any>;
    }) => Record<string, any>);

export interface GridThemeComponentOverrides<Theme = unknown> {
  defaultProps?: Partial<OmniGridProps>;
  styleOverrides?: Record<string, GridStyleOverrideValue<Theme> | undefined>;
}

declare module "@mui/material/styles" {
  interface Components<Theme = unknown> {
    MuiOmniGrid?: GridThemeComponentOverrides<Theme>;
    MuiDataGrid?: GridThemeComponentOverrides<Theme>;
  }
}
