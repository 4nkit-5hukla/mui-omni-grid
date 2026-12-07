import React, { useState } from "react";
import {
  Box,
  Checkbox,
  IconButton,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { GRID_CHECKBOX_SELECTION_FIELD } from "../engine/checkboxColumn";
import { joinGridClasses, omniGridClasses, type OmniGridClasses } from "../engine/classes";
import { DEFAULT_GRID_LOCALE_TEXT } from "../engine/localeText";
import { getFilterOperatorsForColumn } from "../engine/operators";
import type { OmniGridSlotStyles } from "../engine/themeOverrides";
import type {
  GridAggregationModel,
  GridColDef,
  GridColumnGroupingModel,
  GridColumnMenuProps,
  GridFilterModel,
  GridLocaleText,
  GridPinnedColumnFields,
  GridPinnedPosition,
  GridRowGroupingModel,
  GridSortModel,
  GridValidRowModel,
} from "../engine/types";
import { GridColumnMenu } from "./GridColumnMenu";
import {
  buildColumnGroupHeaderRow,
  CHECKBOX_COL_WIDTH,
  DETAIL_TOGGLE_COL_WIDTH,
  type ResolvedColumnLayout,
} from "./layoutHelpers";

export interface GridColumnHeadersProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  layouts: readonly ResolvedColumnLayout<R>[];
  totalWidth: number;
  headerHeight: number;
  columnGroupingModel?: GridColumnGroupingModel;
  checkboxSelection?: boolean;
  hasCheckboxColumn?: boolean;
  hasDetailPanel?: boolean;
  allRowsSelected: boolean;
  someRowsSelected: boolean;
  onToggleSelectAll: (checked: boolean) => void;
  sortModel: GridSortModel;
  onSortModelChange: (model: GridSortModel) => void;
  disableColumnSorting?: boolean;
  disableColumnMenu?: boolean;
  disableColumnResize?: boolean;
  disableColumnReorder?: boolean;
  disableColumnPinning?: boolean;
  disableColumnFilter?: boolean;
  disableColumnSelector?: boolean;
  disableRowGrouping?: boolean;
  disableAggregation?: boolean;
  rowGroupingEnabled?: boolean;
  aggregationEnabled?: boolean;
  pinnedColumns?: GridPinnedColumnFields;
  headerFilters?: boolean;
  filterModel: GridFilterModel;
  onFilterModelChange: (model: GridFilterModel) => void;
  onResizeColumn: (field: string, width: number) => void;
  onMoveColumn: (field: string, targetIndex: number) => void;
  onPinColumn: (field: string, side: GridPinnedPosition | null) => void;
  onHideColumn: (field: string) => void;
  onShowFilterPanel?: (field: string, anchorEl: HTMLElement) => void;
  onShowColumnsPanel?: (anchorEl: HTMLElement) => void;
  rowGroupingModel: GridRowGroupingModel;
  onRowGroupingModelChange: (model: GridRowGroupingModel) => void;
  aggregationModel: GridAggregationModel;
  onAggregationModelChange: (model: GridAggregationModel) => void;
  showColumnVerticalBorder?: boolean;
  classes?: Partial<OmniGridClasses>;
  slotStyles?: OmniGridSlotStyles;
  localeText?: GridLocaleText;
  ColumnMenuSlot?: React.ComponentType<GridColumnMenuProps<any>> | null;
  columnMenuSlotProps?: Partial<GridColumnMenuProps<any>> & Record<string, any>;
}

export function GridColumnHeaders<
  R extends GridValidRowModel = GridValidRowModel,
>({
  layouts,
  totalWidth,
  headerHeight,
  columnGroupingModel,
  checkboxSelection = false,
  hasCheckboxColumn = false,
  hasDetailPanel = false,
  allRowsSelected,
  someRowsSelected,
  onToggleSelectAll,
  sortModel,
  onSortModelChange,
  disableColumnSorting = false,
  disableColumnMenu = false,
  disableColumnResize = false,
  disableColumnReorder = false,
  disableColumnPinning = false,
  disableColumnFilter = false,
  disableColumnSelector = false,
  disableRowGrouping = false,
  disableAggregation = false,
  rowGroupingEnabled = false,
  aggregationEnabled = false,
  pinnedColumns,
  headerFilters = false,
  filterModel,
  onFilterModelChange,
  onResizeColumn,
  onMoveColumn,
  onPinColumn,
  onHideColumn,
  onShowFilterPanel,
  onShowColumnsPanel,
  rowGroupingModel,
  onRowGroupingModelChange,
  aggregationModel,
  onAggregationModelChange,
  showColumnVerticalBorder = false,
  classes,
  slotStyles,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
  ColumnMenuSlot,
  columnMenuSlotProps,
}: GridColumnHeadersProps<R>) {
  const theme = useTheme();
  const stickyHeaderBg =
    [...(slotStyles?.columnHeaders ?? [])]
      .reverse()
      .map((s) => s.backgroundColor ?? s.bgcolor)
      .find(Boolean) ?? theme.palette.background.paper;
  const [menuAnchor, setMenuAnchor] = useState<{
    el: HTMLElement;
    headerEl: HTMLElement;
    col: GridColDef<R>;
  } | null>(null);
  const [dragField, setDragField] = useState<string | null>(null);

  const groupRow = buildColumnGroupHeaderRow(layouts, columnGroupingModel);
  const showSyntheticCheckbox = checkboxSelection && !hasCheckboxColumn;
  const leadingColOffset =
    (showSyntheticCheckbox ? 1 : 0) + (hasDetailPanel ? 1 : 0);

  const handleHeaderClick = (col: GridColDef<R>, e: React.MouseEvent) => {
    if (disableColumnSorting || col.sortable === false || col.type === "actions") {
      return;
    }
    const existing = sortModel.find((s) => s.field === col.field);
    const nextDir: "asc" | "desc" | null =
      !existing
        ? "asc"
        : existing.sort === "asc"
          ? "desc"
          : null;

    if (e.shiftKey) {
      const others = sortModel.filter((s) => s.field !== col.field);
      onSortModelChange(
        nextDir ? [...others, { field: col.field, sort: nextDir }] : others
      );
    } else {
      onSortModelChange(nextDir ? [{ field: col.field, sort: nextDir }] : []);
    }
  };

  const handleResizeMouseDown = (
    e: React.MouseEvent,
    field: string,
    startWidth: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      onResizeColumn(field, startWidth + (ev.clientX - startX));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const setHeaderFilterValue = (col: GridColDef<R>, value: string) => {
    const others = (filterModel.items ?? []).filter(
      (i) => i.field !== col.field
    );
    if (!value) {
      onFilterModelChange({ ...filterModel, items: others });
      return;
    }
    const ops = getFilterOperatorsForColumn(col);
    onFilterModelChange({
      ...filterModel,
      items: [
        ...others,
        {
          id: `hf-${col.field}`,
          field: col.field,
          operator: ops[0]?.value ?? "contains",
          value,
        },
      ],
    });
  };

  return (
    <Box
      role="rowgroup"
      className={joinGridClasses(
        omniGridClasses.columnHeaders,
        "MuiDataGrid-columnHeaders",
        classes?.columnHeaders
      )}
      sx={[
        {
          position: "sticky",
          top: 0,
          zIndex: 4,
          minWidth: totalWidth,
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
        },
        ...(slotStyles?.columnHeaders ?? []),
      ]}
    >
      {/* Column Group Headers */}
      {groupRow && (
        <Stack
          direction="row"
          sx={{
            height: 38,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {showSyntheticCheckbox && (
            <Box sx={{ width: CHECKBOX_COL_WIDTH, flexShrink: 0 }} />
          )}
          {hasDetailPanel && (
            <Box sx={{ width: DETAIL_TOGGLE_COL_WIDTH, flexShrink: 0 }} />
          )}
          {groupRow.map((grp) => (
            <Box
              key={grp.key}
              className={joinGridClasses(
                omniGridClasses.columnGroupHeader,
                classes?.columnGroupHeader
              )}
              sx={{
                width: grp.width,
                flexShrink: 0,
                px: 1.5,
                display: "flex",
                alignItems: "center",
                justifyContent:
                  grp.headerAlign === "left"
                    ? "flex-start"
                    : grp.headerAlign === "right"
                      ? "flex-end"
                      : "center",
                borderRight: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="caption" noWrap sx={{ fontWeight: 700 }}>
                {grp.headerName}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}

      {/* Main Column Headers */}
      <Stack
        direction="row"
        role="row"
        aria-rowindex={1}
        sx={{ height: headerHeight, alignItems: "stretch" }}
      >
        {showSyntheticCheckbox && (
          <Box
            role="columnheader"
            aria-colindex={1}
            className={joinGridClasses(
              omniGridClasses.columnHeader,
              "MuiDataGrid-columnHeader",
              classes?.columnHeader,
              omniGridClasses.columnHeaderCheckbox,
              "MuiDataGrid-columnHeaderCheckbox",
              classes?.columnHeaderCheckbox,
              omniGridClasses.cellCheckbox,
              "MuiDataGrid-cellCheckbox",
              classes?.cellCheckbox
            )}
            sx={[
              {
                width: CHECKBOX_COL_WIDTH,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "sticky",
                left: 0,
                zIndex: 5,
                backgroundColor: stickyHeaderBg,
                backgroundImage: "none",
                borderRight: showColumnVerticalBorder ? 1 : 0,
                borderColor: "divider",
              },
              ...(slotStyles?.columnHeader ?? []),
              ...(slotStyles?.columnHeaderCheckbox ?? []),
            ]}
          >
            <Checkbox
              size="small"
              className={joinGridClasses(
                omniGridClasses.checkboxInput,
                classes?.checkboxInput
              )}
              checked={allRowsSelected}
              indeterminate={someRowsSelected && !allRowsSelected}
              onChange={(e) => onToggleSelectAll(e.target.checked)}
              slotProps={{ input: { "aria-label": "Select all rows" } }}
            />
          </Box>
        )}

        {hasDetailPanel && (
          <Box
            role="columnheader"
            aria-colindex={showSyntheticCheckbox ? 2 : 1}
            sx={{
              width: DETAIL_TOGGLE_COL_WIDTH,
              flexShrink: 0,
              position: "sticky",
              left: showSyntheticCheckbox ? CHECKBOX_COL_WIDTH : 0,
              zIndex: 5,
              backgroundColor: stickyHeaderBg,
              backgroundImage: "none",
              borderRight: showColumnVerticalBorder ? 1 : 0,
              borderColor: "divider",
            }}
          />
        )}

        {layouts.map((layout, idx) => {
          const { colDef: col, width, pinnedSide, stickyOffset } = layout;
          const isCheckCol = col.field === GRID_CHECKBOX_SELECTION_FIELD;
          const colIndex = leadingColOffset + idx;
          const sortItem = sortModel.find((s) => s.field === col.field);
          const sortIndex = sortModel.findIndex((s) => s.field === col.field);
          const isNumeric = col.type === "number";
          const align =
            col.headerAlign ?? col.align ?? (isNumeric ? "right" : isCheckCol ? "center" : "left");

          const isPinned = pinnedSide !== null;
          const pinShadow =
            theme.palette.mode === "dark"
              ? "rgba(0,0,0,0.55)"
              : "rgba(0,0,0,0.15)";
          const stickySx = isPinned
            ? {
                position: "sticky" as const,
                ...(pinnedSide === "left"
                  ? { left: stickyOffset }
                  : { right: stickyOffset }),
                zIndex: 5,
                backgroundColor: stickyHeaderBg,
                backgroundImage: "none",
                boxShadow:
                  pinnedSide === "left"
                    ? `2px 0 4px -2px ${pinShadow}`
                    : `-2px 0 4px -2px ${pinShadow}`,
              }
            : {};

          const canDrag =
            !isCheckCol &&
            !disableColumnReorder &&
            col.disableReorder !== true &&
            !col.field.startsWith("__");

          const isSortable =
            !isCheckCol && !disableColumnSorting && col.sortable !== false;
          const extraHeaderClass =
            typeof col.headerClassName === "function"
              ? col.headerClassName({ field: col.field, colDef: col })
              : col.headerClassName;

          return (
            <Box
              key={col.field}
              role="columnheader"
              aria-colindex={colIndex + 1}
              className={joinGridClasses(
                omniGridClasses.columnHeader,
                "MuiDataGrid-columnHeader",
                classes?.columnHeader,
                isCheckCol && omniGridClasses.columnHeaderCheckbox,
                isCheckCol && "MuiDataGrid-columnHeaderCheckbox",
                isCheckCol && classes?.columnHeaderCheckbox,
                isCheckCol && omniGridClasses.cellCheckbox,
                isCheckCol && "MuiDataGrid-cellCheckbox",
                isCheckCol && classes?.cellCheckbox,
                isSortable && omniGridClasses.columnHeaderSortable,
                isSortable && classes?.columnHeaderSortable,
                sortItem?.sort && omniGridClasses.columnHeaderSorted,
                sortItem?.sort && classes?.columnHeaderSorted,
                pinnedSide === "left" && omniGridClasses.columnHeaderPinnedLeft,
                pinnedSide === "left" && classes?.columnHeaderPinnedLeft,
                pinnedSide === "right" && omniGridClasses.columnHeaderPinnedRight,
                pinnedSide === "right" && classes?.columnHeaderPinnedRight,
                extraHeaderClass
              )}
              aria-sort={
                isCheckCol
                  ? undefined
                  : sortItem?.sort === "asc"
                    ? "ascending"
                    : sortItem?.sort === "desc"
                      ? "descending"
                      : "none"
              }
              draggable={canDrag}
              onDragStart={() => setDragField(col.field)}
              onDragOver={(e) => {
                if (canDrag && dragField && dragField !== col.field) {
                  e.preventDefault();
                }
              }}
              onDrop={() => {
                if (canDrag && dragField && dragField !== col.field) {
                  onMoveColumn(dragField, idx);
                }
                setDragField(null);
              }}
              onClick={(e) => {
                if (!isCheckCol) handleHeaderClick(col, e);
              }}
              sx={[
                {
                  width,
                  flexShrink: 0,
                  px: isCheckCol ? 0 : 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: isCheckCol
                    ? "center"
                    : align === "right"
                      ? "flex-end"
                      : align === "center"
                        ? "center"
                        : "space-between",
                  position: "relative",
                  cursor: isSortable ? "pointer" : "default",
                  userSelect: "none",
                  borderRight: showColumnVerticalBorder ? 1 : 0,
                  borderColor: "divider",
                  "&:hover .omni-col-actions": { opacity: 1 },
                  ...stickySx,
                },
                ...(slotStyles?.columnHeader ?? []),
                ...(isCheckCol ? (slotStyles?.columnHeaderCheckbox ?? []) : []),
              ]}
            >
              {isCheckCol ? (
                <Checkbox
                  size="small"
                  className={joinGridClasses(
                    omniGridClasses.checkboxInput,
                    classes?.checkboxInput
                  )}
                  checked={allRowsSelected}
                  indeterminate={someRowsSelected && !allRowsSelected}
                  onChange={(e) => onToggleSelectAll(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  slotProps={{ input: { "aria-label": "Select all rows" } }}
                />
              ) : (
                <>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    className={joinGridClasses(
                      omniGridClasses.columnHeaderTitleContainer,
                      "MuiDataGrid-columnHeaderTitleContainer",
                      classes?.columnHeaderTitleContainer
                    )}
                    sx={[
                      {
                        minWidth: 0,
                        flex: 1,
                        alignItems: "center",
                        justifyContent:
                          align === "right"
                            ? "flex-end"
                            : align === "center"
                              ? "center"
                              : "flex-start",
                      },
                      ...(slotStyles?.columnHeaderTitleContainer ?? []),
                    ]}
                  >
                    {col.renderHeader ? (
                      col.renderHeader({ field: col.field, colDef: col })
                    ) : (
                      <Typography
                        component="span"
                        variant="subtitle2"
                        noWrap
                        className={joinGridClasses(
                          omniGridClasses.columnHeaderTitle,
                          "MuiDataGrid-columnHeaderTitle",
                          classes?.columnHeaderTitle
                        )}
                        title={col.description ?? col.headerName ?? col.field}
                        sx={[
                          { fontWeight: 600 },
                          ...(slotStyles?.columnHeaderTitle ?? []),
                        ]}
                      >
                        {col.headerName ?? col.field}
                      </Typography>
                    )}

                    {sortItem?.sort === "asc" && (
                      <ArrowUpwardIcon sx={{ fontSize: 16, flexShrink: 0 }} />
                    )}
                    {sortItem?.sort === "desc" && (
                      <ArrowDownwardIcon sx={{ fontSize: 16, flexShrink: 0 }} />
                    )}
                    {sortModel.length > 1 && sortIndex >= 0 && (
                      <Typography variant="caption" color="text.secondary">
                        {sortIndex + 1}
                      </Typography>
                    )}
                  </Stack>

                  {!disableColumnMenu &&
                    !col.disableColumnMenu &&
                    !col.field.startsWith("__") && (
                      <IconButton
                        size="small"
                        color="default"
                        className={joinGridClasses(
                          "omni-col-actions",
                          omniGridClasses.menuIcon,
                          "MuiDataGrid-menuIcon",
                          classes?.menuIcon
                        )}
                        aria-label={`${col.headerName ?? col.field} menu`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const headerEl =
                            (e.currentTarget.closest(
                              '[role="columnheader"]'
                            ) as HTMLElement | null) ?? e.currentTarget;
                          setMenuAnchor({
                            el: e.currentTarget,
                            headerEl,
                            col,
                          });
                        }}
                        sx={[
                          {
                            opacity: 0,
                            transition: "opacity 0.15s",
                            ml: 0.25,
                            p: 0.25,
                          },
                          ...(slotStyles?.menuIcon ?? []),
                        ]}
                      >
                        <MoreVertIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    )}

                  {!disableColumnResize && col.resizable !== false && (
                    <Box
                      className={joinGridClasses(
                        omniGridClasses.columnSeparator,
                        "MuiDataGrid-columnSeparator",
                        classes?.columnSeparator
                      )}
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, col.field, width)
                      }
                      onClick={(e) => e.stopPropagation()}
                      sx={[
                        {
                          position: "absolute",
                          right: 0,
                          top: "20%",
                          bottom: "20%",
                          width: 6,
                          cursor: "col-resize",
                          "&:hover": {
                            borderRight: 2,
                            borderColor: "primary.main",
                          },
                        },
                        ...(slotStyles?.columnSeparator ?? []),
                      ]}
                    />
                  )}
                </>
              )}
            </Box>
          );
        })}
      </Stack>

      {/* Header Filters Row */}
      {headerFilters && (
        <Stack
          direction="row"
          className={joinGridClasses(
            omniGridClasses.headerFilterRow,
            classes?.headerFilterRow
          )}
          sx={{
            height: 44,
            alignItems: "center",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          {showSyntheticCheckbox && (
            <Box sx={{ width: CHECKBOX_COL_WIDTH, flexShrink: 0 }} />
          )}
          {hasDetailPanel && (
            <Box sx={{ width: DETAIL_TOGGLE_COL_WIDTH, flexShrink: 0 }} />
          )}
          {layouts.map((layout) => {
            const { colDef: col, width } = layout;
            const currentVal =
              filterModel.items?.find((i) => i.field === col.field)?.value ?? "";
            const canFilter =
              col.filterable !== false &&
              col.type !== "actions" &&
              !col.field.startsWith("__");

            return (
              <Box
                key={`hf-${col.field}`}
                sx={{ width, flexShrink: 0, px: 1 }}
              >
                {canFilter && (
                  <TextField
                    size="small"
                    variant="standard"
                    fullWidth
                    placeholder={`Filter...`}
                    value={currentVal}
                    onChange={(e) => setHeaderFilterValue(col, e.target.value)}
                  />
                )}
              </Box>
            );
          })}
        </Stack>
      )}

      {/* Column Menu */}
      {ColumnMenuSlot !== null &&
        (() => {
          const ActiveColumnMenu = ColumnMenuSlot ?? GridColumnMenu;
          return (
            <ActiveColumnMenu
              open={Boolean(menuAnchor)}
              anchorEl={menuAnchor?.el ?? null}
              colDef={menuAnchor?.col ?? null}
              onClose={() => setMenuAnchor(null)}
              pinnedColumns={pinnedColumns}
              disableColumnPinning={disableColumnPinning}
              onPinColumn={onPinColumn}
              disableColumnFilter={disableColumnFilter}
              onShowFilterPanel={(field) => {
                const anchor = menuAnchor?.headerEl ?? menuAnchor?.el;
                if (anchor) onShowFilterPanel?.(field, anchor);
              }}
              onHideColumn={onHideColumn}
              disableColumnSelector={disableColumnSelector}
              onShowColumnsPanel={() => {
                const anchor = menuAnchor?.headerEl ?? menuAnchor?.el;
                if (anchor) onShowColumnsPanel?.(anchor);
              }}
              sortModel={sortModel}
              disableColumnSorting={disableColumnSorting}
              onSortModelChange={onSortModelChange}
              rowGroupingEnabled={rowGroupingEnabled}
              disableRowGrouping={disableRowGrouping}
              rowGroupingModel={rowGroupingModel}
              onRowGroupingModelChange={onRowGroupingModelChange}
              aggregationEnabled={aggregationEnabled}
              disableAggregation={disableAggregation}
              aggregationModel={aggregationModel}
              onAggregationModelChange={onAggregationModelChange}
              localeText={localeText}
              {...columnMenuSlotProps}
            />
          );
        })()}
    </Box>
  );
}
