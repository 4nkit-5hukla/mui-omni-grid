import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  CircularProgress,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Popover,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { joinGridClasses, omniGridClasses } from "../engine/classes";
import { DEFAULT_GRID_LOCALE_TEXT } from "../engine/localeText";
import { getFilterOperatorsForColumn } from "../engine/operators";
import {
  mergeGridThemeProps,
  resolveGridStyleOverrides,
} from "../engine/themeOverrides";
import {
  getSelectedRowCountFromModel,
  isRowSelectedInModel,
  selectRangeInSelectionModel,
  selectSingleRowInSelectionModel,
  toggleRowInSelectionModel,
  toggleSelectAllInSelectionModel,
} from "../engine/selection";
import { useGridEngine } from "../engine/useGridEngine";
import { computeVirtualWindow } from "../engine/virtualizer";
import type {
  GridCellCoordinates,
  GridCellSelectionModel,
  GridRowId,
  GridValidRowModel,
  OmniGridProps,
} from "../engine/types";
import { GridColumnHeaders } from "./GridColumnHeaders";
import { GridColumnsPanel } from "./GridColumnsPanel";
import { GridFilterPanel } from "./GridFilterPanel";
import { GridFooter } from "./GridFooter";
import { GridRow } from "./GridRow";
import { GridToolbar } from "./GridToolbar";
import {
  CHECKBOX_COL_WIDTH,
  DENSITY_HEADER_HEIGHT,
  DENSITY_ROW_HEIGHT,
  DETAIL_TOGGLE_COL_WIDTH,
  resolveColumnLayouts,
} from "./layoutHelpers";

const INTERACTIVE_ROW_TARGET_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "label[for]",
  '[role="button"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[contenteditable="true"]',
].join(", ");

function isInteractiveTarget(
  target: EventTarget | null,
  boundary: EventTarget | null
): boolean {
  if (!(target instanceof Element)) return false;
  const match = target.closest(INTERACTIVE_ROW_TARGET_SELECTOR);
  if (!match || match === boundary) return false;
  if (boundary instanceof Node && !boundary.contains(match)) return false;
  return true;
}

export function OmniGrid<R extends GridValidRowModel = GridValidRowModel>(
  inProps: OmniGridProps<R>
) {
  const theme = useTheme();
  const props = mergeGridThemeProps(inProps, theme);
  const {
    autoHeight = false,
    rowHeight: propRowHeight,
    columnHeaderHeight: propHeaderHeight,
    showCellVerticalBorder = false,
    showColumnVerticalBorder = false,
    sx,
    className,
    classes,
    style,
    paginationMode = "client",
    pageSizeOptions = [10, 25, 50, 100],
    hideFooter = false,
    hideFooterPagination = false,
    hideFooterSelectedRowCount = false,
    checkboxSelection = false,
    disableRowSelectionOnClick = false,
    disableMultipleRowSelection = false,
    isRowSelectable,
    cellSelection = false,
    isCellEditable,
    disableColumnSorting = false,
    disableColumnFilter = false,
    disableColumnSelector = false,
    disableColumnMenu = false,
    disableColumnResize = false,
    disableColumnReorder = false,
    disableColumnPinning = false,
    headerFilters = false,
    columnGroupingModel,
    getDetailPanelContent,
    disableRowGrouping = false,
    disableAggregation = false,
    aggregationFunctions,
    localeText: propLocaleText,
    disableVirtualization = false,
    rowBufferPx = 150,
    slots,
    slotProps,
    showToolbar = false,
    onRowClick,
    onRowDoubleClick,
    onCellClick,
    onCellDoubleClick,
    getRowClassName,
    getCellClassName,
  } = props;

  const slotStyles = useMemo(
    () => resolveGridStyleOverrides(theme, props),
    [theme, props]
  );

  const rootElementRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastClickedRowIdRef = useRef<GridRowId | null>(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [viewportHeight, setViewportHeight] = useState(400);
  const [scrollTop, setScrollTop] = useState(0);
  const [focusedCell, setFocusedCell] = useState<GridCellCoordinates | null>(
    null
  );
  const [rangeAnchor, setRangeAnchor] = useState<GridCellCoordinates | null>(
    null
  );
  const [isDraggingCells, setIsDraggingCells] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    mouseX: number;
    mouseY: number;
    id: GridRowId;
    field: string;
  } | null>(null);
  const [preferencePanel, setPreferencePanel] = useState<{
    type: "filters" | "columns";
    anchorEl: HTMLElement;
  } | null>(null);

  const mergedLocaleText = useMemo(
    () => ({ ...DEFAULT_GRID_LOCALE_TEXT, ...propLocaleText }),
    [propLocaleText]
  );

  const rowGroupingEnabled =
    props.rowGroupingModel !== undefined ||
    props.initialState?.rowGrouping !== undefined ||
    props.onRowGroupingModelChange !== undefined;

  const aggregationEnabled =
    props.aggregationModel !== undefined ||
    props.initialState?.aggregation !== undefined ||
    props.onAggregationModelChange !== undefined;

  const scrollToIndexes = useCallback(
    (params: { rowIndex?: number; colIndex?: number }) => {
      const el = scrollContainerRef.current;
      if (!el) return;
      if (params.rowIndex !== undefined) {
        const rh = propRowHeight ?? DENSITY_ROW_HEIGHT.standard;
        el.scrollTop = Math.max(0, params.rowIndex * rh);
      }
    },
    [propRowHeight]
  );

  const engine = useGridEngine(props, scrollToIndexes, rootElementRef);
  const {
    api,
    allColumns,
    visibleColumns,
    hasCheckboxColumn,
    pagination,
    pipeline,
    loading,
    sortModel,
    setSortModel,
    filterModel,
    setFilterModel,
    paginationModel,
    setPaginationModel,
    rowSelectionModel,
    setRowSelectionModel,
    cellSelectionModel,
    setCellSelectionModel,
    columnVisibilityModel,
    setColumnVisibilityModel,
    pinnedColumns,
    pinColumn,
    density,
    setDensity,
    rowGroupingModel,
    setRowGroupingModel,
    aggregationModel,
    setAggregationModel,
    detailPanelExpandedRowIds,
    toggleDetailPanel,
    toggleRowExpansion,
    editingCell,
    setEditingCell,
    startCellEditMode,
    stopCellEditMode,
    setColumnWidth,
    moveColumn,
  } = engine;

  const effectiveRowHeight = propRowHeight ?? DENSITY_ROW_HEIGHT[density];
  const effectiveHeaderHeight =
    propHeaderHeight ?? DENSITY_HEADER_HEIGHT[density];
  const hasDetailPanel = Boolean(getDetailPanelContent);

  const extraLeadingWidth =
    (checkboxSelection && !hasCheckboxColumn ? CHECKBOX_COL_WIDTH : 0) +
    (hasDetailPanel ? DETAIL_TOGGLE_COL_WIDTH : 0);

  // Measure container
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
      if (el.clientHeight > 0) setViewportHeight(el.clientHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Shift + mouse wheel horizontal scroll (preserves native 2-finger horizontal swipes)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey || e.deltaX !== 0 || Math.abs(e.deltaY) === 0) return;
      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      if (maxScrollLeft <= 0) return;
      const canScrollRight = e.deltaY > 0 && el.scrollLeft < maxScrollLeft;
      const canScrollLeft = e.deltaY < 0 && el.scrollLeft > 0;
      if (!canScrollRight && !canScrollLeft) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Stop cell drag on mouseup anywhere
  useEffect(() => {
    if (!isDraggingCells) return;
    const onUp = () => setIsDraggingCells(false);
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
  }, [isDraggingCells]);

  const { layouts, totalWidth } = useMemo(
    () =>
      resolveColumnLayouts(
        visibleColumns,
        pinnedColumns,
        containerWidth,
        extraLeadingWidth
      ),
    [visibleColumns, pinnedColumns, containerWidth, extraLeadingWidth]
  );

  // Virtualization window for main rows
  const virtualWindow = useMemo(
    () =>
      computeVirtualWindow({
        itemCount: pipeline.visibleRows.length,
        scrollOffset: scrollTop,
        viewportSize: viewportHeight,
        overscanPx: rowBufferPx,
        getItemSize: () => effectiveRowHeight,
        disabled: disableVirtualization || autoHeight || hasDetailPanel,
      }),
    [
      pipeline.visibleRows.length,
      scrollTop,
      viewportHeight,
      rowBufferPx,
      effectiveRowHeight,
      disableVirtualization,
      autoHeight,
      hasDetailPanel,
    ]
  );

  const visibleLeafIds = useMemo(
    () => pipeline.visibleRows.filter((n) => n.type === "leaf").map((n) => n.id),
    [pipeline.visibleRows]
  );

  const selectableVisibleIds = useMemo(
    () =>
      pipeline.visibleRows
        .filter((n) => n.type === "leaf")
        .filter((n) =>
          isRowSelectable
            ? isRowSelectable({
                id: n.id,
                row: n.row,
                columns: allColumns,
              })
            : true
        )
        .map((n) => n.id),
    [pipeline.visibleRows, isRowSelectable, allColumns]
  );

  const selectableIdSet = useMemo(
    () => new Set<GridRowId>(selectableVisibleIds),
    [selectableVisibleIds]
  );

  const allRowsSelected =
    selectableVisibleIds.length > 0 &&
    selectableVisibleIds.every((id) =>
      isRowSelectedInModel(rowSelectionModel, id)
    );
  const someRowsSelected = selectableVisibleIds.some((id) =>
    isRowSelectedInModel(rowSelectionModel, id)
  );

  const handleToggleSelectAll = (checked: boolean) => {
    const next = toggleSelectAllInSelectionModel(
      rowSelectionModel,
      selectableVisibleIds,
      checked,
      {
        paginationMode,
        disableMultipleRowSelection,
      }
    );
    setRowSelectionModel(next);
  };

  const handleToggleSelectRow = (id: GridRowId, checked: boolean) => {
    if (!selectableIdSet.has(id)) return;
    lastClickedRowIdRef.current = id;
    const next = toggleRowInSelectionModel(
      rowSelectionModel,
      id,
      checked,
      disableMultipleRowSelection
    );
    setRowSelectionModel(next);
  };

  const handleRowSelectionClick = (
    id: GridRowId,
    ev: Pick<
      React.MouseEvent,
      | "ctrlKey"
      | "metaKey"
      | "shiftKey"
      | "target"
      | "currentTarget"
      | "defaultPrevented"
    >
  ) => {
    if (disableRowSelectionOnClick) return;
    if (ev.defaultPrevented) return;
    if (isInteractiveTarget(ev.target, ev.currentTarget)) return;
    if (!selectableIdSet.has(id)) return;

    const isCtrlOrMeta = Boolean(ev.ctrlKey || ev.metaKey);
    const isShift = Boolean(ev.shiftKey);

    if (isShift && !disableMultipleRowSelection) {
      const next = selectRangeInSelectionModel(
        rowSelectionModel,
        visibleLeafIds,
        lastClickedRowIdRef.current,
        id,
        {
          selectableIds: selectableIdSet,
          keepOtherRows: Boolean(checkboxSelection || isCtrlOrMeta),
          disableMultipleRowSelection,
        }
      );
      if (lastClickedRowIdRef.current === null) {
        lastClickedRowIdRef.current = id;
      }
      setRowSelectionModel(next);
      return;
    }

    lastClickedRowIdRef.current = id;
    const currentlySelected = isRowSelectedInModel(rowSelectionModel, id);

    if (isCtrlOrMeta || checkboxSelection) {
      const next = toggleRowInSelectionModel(
        rowSelectionModel,
        id,
        !currentlySelected,
        disableMultipleRowSelection
      );
      setRowSelectionModel(next);
      return;
    }

    const next = selectSingleRowInSelectionModel(rowSelectionModel, id, {
      candidateIds: selectableVisibleIds,
      deselectIfOnlySelected: true,
    });
    setRowSelectionModel(next);
  };

  // Cell range selection
  const selectCellRange = useCallback(
    (anchor: GridCellCoordinates, extent: GridCellCoordinates) => {
      const rowIds = pipeline.visibleRows.map((n) => n.id);
      const colFields = visibleColumns.map((c) => c.field);
      const r1 = rowIds.indexOf(anchor.id);
      const r2 = rowIds.indexOf(extent.id);
      const c1 = colFields.indexOf(anchor.field);
      const c2 = colFields.indexOf(extent.field);
      if (r1 === -1 || r2 === -1 || c1 === -1 || c2 === -1) return;

      const rMin = Math.min(r1, r2);
      const rMax = Math.max(r1, r2);
      const cMin = Math.min(c1, c2);
      const cMax = Math.max(c1, c2);

      const next: GridCellSelectionModel = {};
      for (let r = rMin; r <= rMax; r++) {
        const rowId = rowIds[r];
        next[rowId] = {};
        for (let c = cMin; c <= cMax; c++) {
          next[rowId][colFields[c]] = true;
        }
      }
      setCellSelectionModel(next);
    },
    [pipeline.visibleRows, visibleColumns, setCellSelectionModel]
  );

  const handleCellMouseDown = (
    id: GridRowId,
    field: string,
    e: React.MouseEvent
  ) => {
    const coord = { id, field };
    setFocusedCell(coord);

    if (cellSelection) {
      if (e.shiftKey && rangeAnchor) {
        selectCellRange(rangeAnchor, coord);
      } else {
        setRangeAnchor(coord);
        setIsDraggingCells(true);
        setCellSelectionModel({ [id]: { [field]: true } });
      }
    }
  };

  const handleCellMouseEnter = (id: GridRowId, field: string) => {
    if (cellSelection && isDraggingCells && rangeAnchor) {
      selectCellRange(rangeAnchor, { id, field });
    }
  };

  // Keyboard navigation, Space selection toggle & Ctrl/Cmd+C copy
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
      if (!editingCell) {
        void api.copySelectedToClipboard();
      }
      return;
    }

    if (editingCell) return;

    const rowIds = pipeline.visibleRows.map((n) => n.id);
    const colFields = visibleColumns.map((c) => c.field);
    if (rowIds.length === 0 || colFields.length === 0) return;

    if (e.key === " " || e.code === "Space") {
      if (isInteractiveTarget(e.target, e.currentTarget)) {
        return;
      }
      const targetEl = e.target as HTMLElement | null;
      const rowAttr =
        targetEl?.closest?.("[data-rowid]")?.getAttribute("data-rowid") ??
        targetEl?.closest?.('[role="row"][data-id]')?.getAttribute("data-id");
      const fallbackRowNode =
        rowAttr != null
          ? pipeline.visibleRows.find((n) => String(n.id) === rowAttr)
          : undefined;
      const targetRowId = focusedCell?.id ?? fallbackRowNode?.id;
      if (targetRowId === undefined) return;

      if (checkboxSelection || !disableRowSelectionOnClick) {
        if (!selectableIdSet.has(targetRowId)) return;
        e.preventDefault();
        if (e.shiftKey && !disableMultipleRowSelection) {
          const next = selectRangeInSelectionModel(
            rowSelectionModel,
            visibleLeafIds,
            lastClickedRowIdRef.current,
            targetRowId,
            {
              selectableIds: selectableIdSet,
              keepOtherRows: true,
              disableMultipleRowSelection,
            }
          );
          if (lastClickedRowIdRef.current === null) {
            lastClickedRowIdRef.current = targetRowId;
          }
          setRowSelectionModel(next);
          return;
        }
        handleToggleSelectRow(
          targetRowId,
          !isRowSelectedInModel(rowSelectionModel, targetRowId)
        );
      }
      return;
    }

    const rIdx = focusedCell ? rowIds.indexOf(focusedCell.id) : 0;
    const cIdx = focusedCell ? colFields.indexOf(focusedCell.field) : 0;
    if (rIdx === -1 || cIdx === -1) return;

    let nextR = rIdx;
    let nextC = cIdx;

    if (e.key === "ArrowDown") {
      nextR = focusedCell ? Math.min(rowIds.length - 1, rIdx + 1) : 0;
    } else if (e.key === "ArrowUp") {
      nextR = focusedCell ? Math.max(0, rIdx - 1) : 0;
    } else if (e.key === "ArrowRight") {
      nextC = focusedCell ? Math.min(colFields.length - 1, cIdx + 1) : 0;
    } else if (e.key === "ArrowLeft") {
      nextC = focusedCell ? Math.max(0, cIdx - 1) : 0;
    } else {
      return;
    }

    e.preventDefault();
    const nextId = rowIds[nextR];
    const nextField = colFields[nextC];
    setFocusedCell({ id: nextId, field: nextField });

    const targetCell = scrollContainerRef.current?.querySelector<HTMLElement>(
      `[data-rowid="${String(nextId)}"][data-field="${nextField}"]`
    );
    targetCell?.focus();
  };

  const CellSlot = slots?.cell;
  const ToolbarSlot = slots?.toolbar;
  const FooterSlot = slots?.footer;
  const LoadingOverlaySlot = slots?.loadingOverlay;
  const NoRowsOverlaySlot = slots?.noRowsOverlay;
  const NoResultsOverlaySlot = slots?.noResultsOverlay;

  const selectedCount = getSelectedRowCountFromModel(
    rowSelectionModel,
    pipeline.totalRowCount
  );
  const pinnedTopOffset = 2;
  const visibleStartRowIndex = pinnedTopOffset + pipeline.pinnedTopNodes.length;

  const hasToolbar = showToolbar || Boolean(ToolbarSlot);
  const showEmpty = !loading && pipeline.visibleRows.length === 0;
  const isFilteredEmpty =
    showEmpty &&
    props.rows.length > 0 &&
    ((filterModel.items?.length ?? 0) > 0 ||
      (filterModel.quickFilterValues?.length ?? 0) > 0);

  return (
    <Paper
      ref={rootElementRef}
      variant="outlined"
      role="grid"
      aria-rowcount={pipeline.totalRowCount}
      aria-colcount={
        visibleColumns.length +
        (checkboxSelection && !hasCheckboxColumn ? 1 : 0) +
        (hasDetailPanel ? 1 : 0)
      }
      aria-multiselectable={!disableMultipleRowSelection}
      onKeyDown={handleKeyDown}
      className={joinGridClasses(
        omniGridClasses.root,
        "MuiDataGrid-root",
        classes?.root,
        className
      )}
      style={style}
      sx={[
        {
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: autoHeight ? "auto" : "100%",
          minHeight: autoHeight ? undefined : 200,
          overflow: "hidden",
        },
        ...(slotStyles.root ?? []),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {/* Toolbar */}
      {hasToolbar &&
        (ToolbarSlot ? (
          <ToolbarSlot api={api} {...slotProps?.toolbar} />
        ) : (
          <GridToolbar
            api={api}
            columns={allColumns}
            filterModel={filterModel}
            onFilterModelChange={setFilterModel}
            columnVisibilityModel={columnVisibilityModel}
            onColumnVisibilityModelChange={setColumnVisibilityModel}
            pinnedColumns={pinnedColumns}
            onPinColumn={pinColumn}
            density={density}
            onDensityChange={setDensity}
            rowGroupingModel={rowGroupingModel}
            onRowGroupingModelChange={setRowGroupingModel}
            disableColumnSelector={disableColumnSelector}
            disableColumnFilter={disableColumnFilter}
            disableColumnPinning={disableColumnPinning}
            classes={classes}
            slotStyles={slotStyles}
            {...slotProps?.toolbar}
          />
        ))}

      {/* Main Content Wrapper */}
      <Box
        className={joinGridClasses(
          omniGridClasses.main,
          "MuiDataGrid-main",
          classes?.main
        )}
        sx={[
          {
            flex: 1,
            minHeight: autoHeight ? 140 : 0,
            display: "flex",
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
          },
          ...(slotStyles.main ?? []),
        ]}
      >
        {/* Scrollable Grid Viewport */}
        <Box
          ref={scrollContainerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          className={joinGridClasses(
            omniGridClasses.virtualScroller,
            "MuiDataGrid-virtualScroller",
            classes?.virtualScroller
          )}
          sx={[
            {
              flex: 1,
              minHeight: 0,
              overflow: "auto",
              position: "relative",
            },
            ...(slotStyles.virtualScroller ?? []),
          ]}
        >
        {/* Sticky Column Headers */}
        <GridColumnHeaders
          layouts={layouts}
          totalWidth={totalWidth}
          headerHeight={effectiveHeaderHeight}
          columnGroupingModel={columnGroupingModel}
          checkboxSelection={checkboxSelection}
          hasCheckboxColumn={hasCheckboxColumn}
          hasDetailPanel={hasDetailPanel}
          allRowsSelected={allRowsSelected}
          someRowsSelected={someRowsSelected}
          onToggleSelectAll={handleToggleSelectAll}
          sortModel={sortModel}
          onSortModelChange={setSortModel}
          disableColumnSorting={disableColumnSorting}
          disableColumnMenu={disableColumnMenu}
          disableColumnResize={disableColumnResize}
          disableColumnReorder={disableColumnReorder}
          disableColumnPinning={disableColumnPinning}
          disableColumnFilter={disableColumnFilter}
          disableColumnSelector={disableColumnSelector}
          disableRowGrouping={disableRowGrouping}
          disableAggregation={disableAggregation}
          rowGroupingEnabled={rowGroupingEnabled}
          aggregationEnabled={aggregationEnabled}
          pinnedColumns={pinnedColumns}
          headerFilters={headerFilters}
          filterModel={filterModel}
          onFilterModelChange={setFilterModel}
          onResizeColumn={setColumnWidth}
          onMoveColumn={moveColumn}
          onPinColumn={pinColumn}
          onHideColumn={(field) =>
            setColumnVisibilityModel({
              ...columnVisibilityModel,
              [field]: false,
            })
          }
          onShowFilterPanel={(field, anchorEl) => {
            const col = allColumns.find((c) => c.field === field);
            if (col && !filterModel.items?.some((i) => i.field === field)) {
              const ops = getFilterOperatorsForColumn(col);
              setFilterModel({
                ...filterModel,
                items: [
                  ...(filterModel.items ?? []),
                  {
                    id: Date.now() + Math.random(),
                    field,
                    operator: ops[0]?.value ?? "contains",
                    value: "",
                  },
                ],
              });
            }
            setPreferencePanel({ type: "filters", anchorEl });
          }}
          onShowColumnsPanel={(anchorEl) => {
            setPreferencePanel({ type: "columns", anchorEl });
          }}
          rowGroupingModel={rowGroupingModel}
          onRowGroupingModelChange={setRowGroupingModel}
          aggregationModel={aggregationModel}
          onAggregationModelChange={setAggregationModel}
          showColumnVerticalBorder={showColumnVerticalBorder}
          classes={classes}
          slotStyles={slotStyles}
          localeText={mergedLocaleText}
          ColumnMenuSlot={slots?.columnMenu}
          columnMenuSlotProps={slotProps?.columnMenu}
        />

        {/* Pinned Top Rows */}
        {pipeline.pinnedTopNodes.map((node, pIdx) => (
          <GridRow
            key={`pinned-top-${node.id}`}
            node={node}
            rowIndex={pinnedTopOffset + pIdx}
            layouts={layouts}
            allColumns={allColumns}
            totalWidth={totalWidth}
            rowHeight={effectiveRowHeight}
            api={api}
            checkboxSelection={checkboxSelection}
            hasCheckboxColumn={hasCheckboxColumn}
            CellSlot={CellSlot}
            cellSlotProps={slotProps?.cell}
            isSelected={isRowSelectedInModel(rowSelectionModel, node.id)}
            isSelectable={false}
            onToggleSelectRow={handleToggleSelectRow}
            hasDetailPanel={false}
            isDetailExpanded={false}
            onToggleDetailPanel={toggleDetailPanel}
            onToggleRowExpansion={toggleRowExpansion}
            editingCell={editingCell}
            onStartEdit={startCellEditMode}
            onChangeEditValue={(val) =>
              setEditingCell((prev) => (prev ? { ...prev, value: val } : null))
            }
            onStopEdit={stopCellEditMode}
            isCellEditable={isCellEditable}
            cellSelection={cellSelection}
            cellSelectionModel={cellSelectionModel}
            focusedCell={focusedCell}
            onCellMouseDown={handleCellMouseDown}
            onCellMouseEnter={handleCellMouseEnter}
            showCellVerticalBorder={showCellVerticalBorder}
            classes={classes}
            slotStyles={slotStyles}
          />
        ))}

        {/* Loading indicator (top LinearProgress bar by default, matching MUI v9) */}
        {loading &&
          (LoadingOverlaySlot ? (
            <Box
              className={joinGridClasses(
                omniGridClasses.overlay,
                "MuiDataGrid-overlay",
                classes?.overlay
              )}
              sx={[
                {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  py: 6,
                },
                ...(slotStyles.overlay ?? []),
              ]}
            >
              <LoadingOverlaySlot {...slotProps?.loadingOverlay} />
            </Box>
          ) : slotProps?.loadingOverlay?.variant === "circular-progress" ? (
            <Box
              className={joinGridClasses(
                omniGridClasses.overlay,
                "MuiDataGrid-overlay",
                classes?.overlay
              )}
              sx={[
                {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  py: 6,
                },
                ...(slotStyles.overlay ?? []),
              ]}
            >
              <CircularProgress size={32} />
            </Box>
          ) : (
            <Box
              className={joinGridClasses(
                omniGridClasses.overlay,
                "MuiDataGrid-overlay",
                classes?.overlay
              )}
              sx={[
                {
                  position: "sticky",
                  left: 0,
                  right: 0,
                  zIndex: 3,
                  width: "100%",
                },
                ...(slotStyles.overlay ?? []),
              ]}
            >
              <LinearProgress {...slotProps?.loadingOverlay} />
            </Box>
          ))}

        {/* Empty / Virtualized Main Rows */}
        {loading && pipeline.visibleRows.length === 0 ? (
          <Box sx={{ minHeight: 160 }} />
        ) : showEmpty ? (
          <Box
            className={joinGridClasses(
              omniGridClasses.overlay,
              "MuiDataGrid-overlay",
              classes?.overlay
            )}
            sx={[
              {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                py: 6,
              },
              ...(slotStyles.overlay ?? []),
            ]}
          >
            {isFilteredEmpty ? (
              NoResultsOverlaySlot ? (
                <NoResultsOverlaySlot {...slotProps?.noResultsOverlay} />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No results found.
                </Typography>
              )
            ) : NoRowsOverlaySlot ? (
              <NoRowsOverlaySlot {...slotProps?.noRowsOverlay} />
            ) : (
              <Typography variant="body2" color="text.secondary">
                No rows
              </Typography>
            )}
          </Box>
        ) : !loading || !LoadingOverlaySlot ? (
          <Box
            role="rowgroup"
            className={joinGridClasses(
              omniGridClasses.virtualScrollerContent,
              classes?.virtualScrollerContent
            )}
          >
            {virtualWindow.offsetBefore > 0 && (
              <Box sx={{ height: virtualWindow.offsetBefore }} />
            )}
            {virtualWindow.items.map((vItem) => {
              const node = pipeline.visibleRows[vItem.index];
              if (!node) return null;
              return (
                <GridRow
                  key={node.id}
                  node={node}
                  rowIndex={visibleStartRowIndex + vItem.index}
                  layouts={layouts}
                  allColumns={allColumns}
                  totalWidth={totalWidth}
                  rowHeight={effectiveRowHeight}
                  api={api}
                  checkboxSelection={checkboxSelection}
                  hasCheckboxColumn={hasCheckboxColumn}
                  CellSlot={CellSlot}
                  cellSlotProps={slotProps?.cell}
                  isSelected={isRowSelectedInModel(rowSelectionModel, node.id)}
                  isSelectable={node.type === "leaf" && selectableIdSet.has(node.id)}
                  onToggleSelectRow={handleToggleSelectRow}
                  hasDetailPanel={hasDetailPanel}
                  isDetailExpanded={detailPanelExpandedRowIds.includes(node.id)}
                  onToggleDetailPanel={toggleDetailPanel}
                  getDetailPanelContent={getDetailPanelContent}
                  onToggleRowExpansion={toggleRowExpansion}
                  editingCell={editingCell}
                  onStartEdit={startCellEditMode}
                  onChangeEditValue={(val) =>
                    setEditingCell((prev) =>
                      prev ? { ...prev, value: val } : null
                    )
                  }
                  onStopEdit={stopCellEditMode}
                  isCellEditable={isCellEditable}
                  cellSelection={cellSelection}
                  cellSelectionModel={cellSelectionModel}
                  focusedCell={focusedCell}
                  onCellMouseDown={handleCellMouseDown}
                  onCellMouseEnter={handleCellMouseEnter}
                  onCellClick={onCellClick}
                  onCellDoubleClick={onCellDoubleClick}
                  onRowClick={(params, ev) => {
                    onRowClick?.(params, ev);
                    handleRowSelectionClick(params.id, ev);
                  }}
                  onRowDoubleClick={onRowDoubleClick}
                  showCellVerticalBorder={showCellVerticalBorder}
                  aggregationModel={aggregationModel}
                  aggregationFunctions={aggregationFunctions}
                  getRowClassName={getRowClassName}
                  getCellClassName={getCellClassName}
                  classes={classes}
                  slotStyles={slotStyles}
                  onContextMenuCell={(e, id, field) => {
                    e.preventDefault();
                    setContextMenu({
                      mouseX: e.clientX + 2,
                      mouseY: e.clientY - 6,
                      id,
                      field,
                    });
                  }}
                />
              );
            })}
            {virtualWindow.offsetAfter > 0 && (
              <Box sx={{ height: virtualWindow.offsetAfter }} />
            )}
          </Box>
        ) : null}

        {/* Pinned Bottom Rows */}
        {pipeline.pinnedBottomNodes.map((node, bIdx) => (
          <GridRow
            key={`pinned-bottom-${node.id}`}
            node={node}
            rowIndex={
              visibleStartRowIndex + pipeline.visibleRows.length + bIdx
            }
            layouts={layouts}
            allColumns={allColumns}
            totalWidth={totalWidth}
            rowHeight={effectiveRowHeight}
            api={api}
            checkboxSelection={checkboxSelection}
            hasCheckboxColumn={hasCheckboxColumn}
            CellSlot={CellSlot}
            cellSlotProps={slotProps?.cell}
            isSelected={isRowSelectedInModel(rowSelectionModel, node.id)}
            isSelectable={false}
            onToggleSelectRow={handleToggleSelectRow}
            hasDetailPanel={false}
            isDetailExpanded={false}
            onToggleDetailPanel={toggleDetailPanel}
            onToggleRowExpansion={toggleRowExpansion}
            editingCell={editingCell}
            onStartEdit={startCellEditMode}
            onChangeEditValue={(val) =>
              setEditingCell((prev) => (prev ? { ...prev, value: val } : null))
            }
            onStopEdit={stopCellEditMode}
            isCellEditable={isCellEditable}
            cellSelection={cellSelection}
            cellSelectionModel={cellSelectionModel}
            focusedCell={focusedCell}
            onCellMouseDown={handleCellMouseDown}
            onCellMouseEnter={handleCellMouseEnter}
            showCellVerticalBorder={showCellVerticalBorder}
            classes={classes}
            slotStyles={slotStyles}
          />
        ))}
        </Box>
      </Box>

      {/* Footer */}
      {!hideFooter &&
        (FooterSlot ? (
          <FooterSlot {...slotProps?.footer} />
        ) : (
          <GridFooter
            totalRowCount={pipeline.totalRowCount}
            selectedCount={selectedCount}
            pagination={pagination}
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            pageSizeOptions={pageSizeOptions}
            hideFooterPagination={hideFooterPagination}
            hideFooterSelectedRowCount={hideFooterSelectedRowCount}
            aggregationModel={aggregationModel}
            aggregationFunctions={aggregationFunctions}
            footerAggregations={pipeline.footerAggregations}
            columns={allColumns}
            PaginationSlot={slots?.pagination}
            paginationSlotProps={slotProps?.pagination}
            classes={classes}
            slotStyles={slotStyles}
            {...slotProps?.footer}
          />
        ))}

      {/* Context Menu */}
      <Menu
        open={Boolean(contextMenu)}
        onClose={() => setContextMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={
          contextMenu
            ? { top: contextMenu.mouseY, left: contextMenu.mouseX }
            : undefined
        }
      >
        <MenuItem
          onClick={() => {
            void api.copySelectedToClipboard();
            setContextMenu(null);
          }}
        >
          Copy selection
        </MenuItem>
        {contextMenu && !disableColumnPinning && (
          <MenuItem
            onClick={() => {
              pinColumn(contextMenu.field, "left");
              setContextMenu(null);
            }}
          >
            Pin column left
          </MenuItem>
        )}
        {contextMenu && !disableColumnPinning && (
          <MenuItem
            onClick={() => {
              pinColumn(contextMenu.field, "right");
              setContextMenu(null);
            }}
          >
            Pin column right
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            api.exportDataAsCsv();
            setContextMenu(null);
          }}
        >
          Export CSV
        </MenuItem>
        <MenuItem
          onClick={() => {
            api.exportDataAsExcel();
            setContextMenu(null);
          }}
        >
          Export Excel (.xlsx)
        </MenuItem>
      </Menu>

      {/* Preference Panel Popover (Filter / Manage columns opened from Column Menu) */}
      <Popover
        open={Boolean(preferencePanel)}
        anchorEl={preferencePanel?.anchorEl}
        onClose={() => setPreferencePanel(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        {preferencePanel?.type === "filters" && (
          <GridFilterPanel
            columns={allColumns}
            filterModel={filterModel}
            onFilterModelChange={setFilterModel}
          />
        )}
        {preferencePanel?.type === "columns" && (
          <GridColumnsPanel
            columns={allColumns}
            columnVisibilityModel={columnVisibilityModel}
            onColumnVisibilityModelChange={setColumnVisibilityModel}
            pinnedColumns={pinnedColumns}
            onPinColumn={pinColumn}
            disableColumnPinning={disableColumnPinning}
          />
        )}
      </Popover>
    </Paper>
  );
}

/** Component aliases */
export const DataGrid = OmniGrid;
export const DataGridPro = OmniGrid;
export const DataGridPremium = OmniGrid;
