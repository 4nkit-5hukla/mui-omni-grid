import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  CircularProgress,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from "@mui/material";
import { useThemeProps } from "@mui/material/styles";
import { joinGridClasses, omniGridClasses } from "../engine/classes";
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

export function OmniGrid<R extends GridValidRowModel = GridValidRowModel>(
  inProps: OmniGridProps<R>
) {
  const props = useThemeProps({ props: inProps, name: "MuiOmniGrid" });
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
    pagination = false,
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
    aggregationFunctions,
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

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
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

  const engine = useGridEngine(props, scrollToIndexes);
  const {
    api,
    allColumns,
    visibleColumns,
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
    (checkboxSelection ? CHECKBOX_COL_WIDTH : 0) +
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

  // Selection helpers
  const selectedSet = useMemo(
    () => new Set<GridRowId>(rowSelectionModel),
    [rowSelectionModel]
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

  const allRowsSelected =
    selectableVisibleIds.length > 0 &&
    selectableVisibleIds.every((id) => selectedSet.has(id));
  const someRowsSelected = selectableVisibleIds.some((id) =>
    selectedSet.has(id)
  );

  const handleToggleSelectAll = (checked: boolean) => {
    if (disableMultipleRowSelection) return;
    if (checked) {
      const next = Array.from(
        new Set([...rowSelectionModel, ...selectableVisibleIds])
      );
      setRowSelectionModel(next);
    } else {
      const removeSet = new Set(selectableVisibleIds);
      setRowSelectionModel(rowSelectionModel.filter((id) => !removeSet.has(id)));
    }
  };

  const handleToggleSelectRow = (id: GridRowId, checked: boolean) => {
    if (disableMultipleRowSelection) {
      setRowSelectionModel(checked ? [id] : []);
      return;
    }
    if (checked) {
      if (!selectedSet.has(id)) {
        setRowSelectionModel([...rowSelectionModel, id]);
      }
    } else {
      setRowSelectionModel(rowSelectionModel.filter((x) => x !== id));
    }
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

  // Keyboard navigation & Ctrl/Cmd+C copy
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
      if (!editingCell) {
        void api.copySelectedToClipboard();
      }
      return;
    }

    if (!focusedCell || editingCell) return;

    const rowIds = pipeline.visibleRows.map((n) => n.id);
    const colFields = visibleColumns.map((c) => c.field);
    const rIdx = rowIds.indexOf(focusedCell.id);
    const cIdx = colFields.indexOf(focusedCell.field);
    if (rIdx === -1 || cIdx === -1) return;

    let nextR = rIdx;
    let nextC = cIdx;

    if (e.key === "ArrowDown") nextR = Math.min(rowIds.length - 1, rIdx + 1);
    else if (e.key === "ArrowUp") nextR = Math.max(0, rIdx - 1);
    else if (e.key === "ArrowRight")
      nextC = Math.min(colFields.length - 1, cIdx + 1);
    else if (e.key === "ArrowLeft") nextC = Math.max(0, cIdx - 1);
    else return;

    e.preventDefault();
    setFocusedCell({ id: rowIds[nextR], field: colFields[nextC] });
  };

  const ToolbarSlot = slots?.toolbar;
  const FooterSlot = slots?.footer;
  const LoadingOverlaySlot = slots?.loadingOverlay;
  const NoRowsOverlaySlot = slots?.noRowsOverlay;
  const NoResultsOverlaySlot = slots?.noResultsOverlay;

  const hasToolbar = showToolbar || Boolean(ToolbarSlot);
  const showEmpty = !loading && pipeline.visibleRows.length === 0;
  const isFilteredEmpty =
    showEmpty &&
    props.rows.length > 0 &&
    ((filterModel.items?.length ?? 0) > 0 ||
      (filterModel.quickFilterValues?.length ?? 0) > 0);

  return (
    <Paper
      variant="outlined"
      role="grid"
      aria-rowcount={pipeline.totalRowCount}
      aria-colcount={visibleColumns.length}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={joinGridClasses(
        omniGridClasses.root,
        classes?.root,
        className
      )}
      style={style}
      sx={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: autoHeight ? "auto" : 460,
        overflow: "hidden",
        outline: "none",
        ...sx,
      }}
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
            {...slotProps?.toolbar}
          />
        ))}

      {/* Scrollable Grid Viewport */}
      <Box
        ref={scrollContainerRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className={joinGridClasses(
          omniGridClasses.main,
          omniGridClasses.virtualScroller,
          classes?.main,
          classes?.virtualScroller
        )}
        sx={{
          flex: 1,
          minHeight: autoHeight ? 140 : 0,
          overflow: "auto",
          position: "relative",
        }}
      >
        {/* Sticky Column Headers */}
        <GridColumnHeaders
          layouts={layouts}
          totalWidth={totalWidth}
          headerHeight={effectiveHeaderHeight}
          columnGroupingModel={columnGroupingModel}
          checkboxSelection={checkboxSelection}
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
          rowGroupingModel={rowGroupingModel}
          onRowGroupingModelChange={setRowGroupingModel}
          aggregationModel={aggregationModel}
          onAggregationModelChange={setAggregationModel}
          showColumnVerticalBorder={showColumnVerticalBorder}
          classes={classes}
        />

        {/* Pinned Top Rows */}
        {pipeline.pinnedTopNodes.map((node) => (
          <GridRow
            key={`pinned-top-${node.id}`}
            node={node}
            layouts={layouts}
            allColumns={allColumns}
            totalWidth={totalWidth}
            rowHeight={effectiveRowHeight}
            api={api}
            checkboxSelection={checkboxSelection}
            isSelected={selectedSet.has(node.id)}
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
          />
        ))}

        {/* Virtualized Main Rows */}
        {loading ? (
          <Box
            className={joinGridClasses(
              omniGridClasses.overlay,
              classes?.overlay
            )}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              py: 6,
            }}
          >
            {LoadingOverlaySlot ? (
              <LoadingOverlaySlot {...slotProps?.loadingOverlay} />
            ) : (
              <CircularProgress size={32} />
            )}
          </Box>
        ) : showEmpty ? (
          <Box
            className={joinGridClasses(
              omniGridClasses.overlay,
              classes?.overlay
            )}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              py: 6,
            }}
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
        ) : (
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
                  layouts={layouts}
                  allColumns={allColumns}
                  totalWidth={totalWidth}
                  rowHeight={effectiveRowHeight}
                  api={api}
                  checkboxSelection={checkboxSelection}
                  isSelected={selectedSet.has(node.id)}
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
                    if (!disableRowSelectionOnClick && !checkboxSelection) {
                      handleToggleSelectRow(
                        params.id,
                        !selectedSet.has(params.id)
                      );
                    }
                  }}
                  onRowDoubleClick={onRowDoubleClick}
                  showCellVerticalBorder={showCellVerticalBorder}
                  aggregationModel={aggregationModel}
                  aggregationFunctions={aggregationFunctions}
                  getRowClassName={getRowClassName}
                  getCellClassName={getCellClassName}
                  classes={classes}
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
        )}

        {/* Pinned Bottom Rows */}
        {pipeline.pinnedBottomNodes.map((node) => (
          <GridRow
            key={`pinned-bottom-${node.id}`}
            node={node}
            layouts={layouts}
            allColumns={allColumns}
            totalWidth={totalWidth}
            rowHeight={effectiveRowHeight}
            api={api}
            checkboxSelection={checkboxSelection}
            isSelected={selectedSet.has(node.id)}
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
          />
        ))}
      </Box>

      {/* Footer */}
      {!hideFooter &&
        (FooterSlot ? (
          <FooterSlot {...slotProps?.footer} />
        ) : (
          <GridFooter
            totalRowCount={pipeline.totalRowCount}
            selectedCount={rowSelectionModel.length}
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
    </Paper>
  );
}

/** Component aliases */
export const DataGrid = OmniGrid;
export const DataGridPro = OmniGrid;
export const DataGridPremium = OmniGrid;
