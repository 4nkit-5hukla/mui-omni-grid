import React from "react";
import {
  Box,
  Checkbox,
  Collapse,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import { GRID_CHECKBOX_SELECTION_FIELD } from "../engine/checkboxColumn";
import {
  joinGridClasses,
  omniGridClasses,
  type OmniGridClasses,
} from "../engine/classes";
import { BUILTIN_AGGREGATION_FUNCTIONS } from "../engine/operators";
import { formatCellValue, getCellValue } from "../engine/pipeline";
import type { OmniGridSlotStyles } from "../engine/themeOverrides";
import type {
  GridAggregationFunction,
  GridAggregationModel,
  GridApi,
  GridCellCoordinates,
  GridCellParams,
  GridCellProps,
  GridCellSelectionModel,
  GridColDef,
  GridRowId,
  GridRowNode,
  GridRowParams,
  GridValidRowModel,
} from "../engine/types";
import type { EditingCellState } from "../engine/useGridEngine";
import { GridCell } from "./GridCell";
import {
  CHECKBOX_COL_WIDTH,
  DETAIL_TOGGLE_COL_WIDTH,
  type ResolvedColumnLayout,
} from "./layoutHelpers";

export interface GridRowProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  node: GridRowNode<R>;
  rowIndex?: number;
  layouts: readonly ResolvedColumnLayout<R>[];
  allColumns: readonly GridColDef<R>[];
  totalWidth: number;
  rowHeight: number;
  api: GridApi;
  checkboxSelection?: boolean;
  hasCheckboxColumn?: boolean;
  CellSlot?: React.ComponentType<GridCellProps<any>> | null;
  cellSlotProps?: Record<string, any>;
  isSelected: boolean;
  isSelectable?: boolean;
  onToggleSelectRow: (id: GridRowId, checked: boolean) => void;
  hasDetailPanel: boolean;
  isDetailExpanded: boolean;
  onToggleDetailPanel: (id: GridRowId) => void;
  getDetailPanelContent?: (params: GridRowParams<R>) => React.ReactNode;
  onToggleRowExpansion: (id: GridRowId) => void;
  editingCell: EditingCellState | null;
  onStartEdit: (params: { id: GridRowId; field: string }) => void;
  onChangeEditValue: (value: any) => void;
  onStopEdit: (params: {
    id: GridRowId;
    field: string;
    ignoreModifications?: boolean;
  }) => void;
  isCellEditable?: (params: GridCellParams<R>) => boolean;
  cellSelection?: boolean;
  cellSelectionModel: GridCellSelectionModel;
  focusedCell: GridCellCoordinates | null;
  onCellMouseDown: (
    id: GridRowId,
    field: string,
    e: React.MouseEvent
  ) => void;
  onCellMouseEnter: (id: GridRowId, field: string) => void;
  onCellClick?: (params: GridCellParams<R>, event: React.MouseEvent) => void;
  onCellDoubleClick?: (
    params: GridCellParams<R>,
    event: React.MouseEvent
  ) => void;
  onRowClick?: (params: GridRowParams<R>, event: React.MouseEvent) => void;
  onRowDoubleClick?: (
    params: GridRowParams<R>,
    event: React.MouseEvent
  ) => void;
  showCellVerticalBorder?: boolean;
  aggregationModel?: GridAggregationModel;
  aggregationFunctions?: Record<string, GridAggregationFunction>;
  getRowClassName?: (params: GridRowParams<R>) => string;
  getCellClassName?: (params: GridCellParams<R>) => string;
  onContextMenuCell?: (
    e: React.MouseEvent,
    id: GridRowId,
    field: string
  ) => void;
  classes?: Partial<OmniGridClasses>;
  slotStyles?: OmniGridSlotStyles;
}

export function GridRow<R extends GridValidRowModel = GridValidRowModel>({
  node,
  rowIndex = 2,
  layouts,
  allColumns,
  totalWidth,
  rowHeight,
  api,
  checkboxSelection = false,
  hasCheckboxColumn = false,
  CellSlot,
  cellSlotProps,
  isSelected,
  isSelectable = true,
  onToggleSelectRow,
  hasDetailPanel,
  isDetailExpanded,
  onToggleDetailPanel,
  getDetailPanelContent,
  onToggleRowExpansion,
  editingCell,
  onStartEdit,
  onChangeEditValue,
  onStopEdit,
  isCellEditable,
  cellSelection = false,
  cellSelectionModel,
  focusedCell,
  onCellMouseDown,
  onCellMouseEnter,
  onCellClick,
  onCellDoubleClick,
  onRowClick,
  onRowDoubleClick,
  showCellVerticalBorder = false,
  aggregationModel,
  aggregationFunctions,
  getRowClassName,
  getCellClassName,
  onContextMenuCell,
  classes,
  slotStyles,
}: GridRowProps<R>) {
  const theme = useTheme();
  const isGroup = node.type === "group";
  const isPinned = node.type === "pinnedTop" || node.type === "pinnedBottom";

  const rowParams: GridRowParams<R> = {
    id: node.id,
    row: node.row,
    columns: allColumns as GridColDef<R>[],
  };

  const extraRowClass = getRowClassName ? getRowClassName(rowParams) : "";

  const renderEditInput = (col: GridColDef<R>, currentVal: any) => {
    if (col.renderEditCell) {
      return col.renderEditCell({
        id: node.id,
        field: col.field,
        value: currentVal,
        formattedValue: String(currentVal ?? ""),
        row: node.row,
        colDef: col,
        isEditable: true,
        hasFocus: true,
        tabIndex: 0,
        api,
      });
    }

    if (col.type === "boolean") {
      return (
        <Checkbox
          size="small"
          autoFocus
          className={joinGridClasses(
            omniGridClasses.editInputCell,
            "MuiDataGrid-editInputCell",
            classes?.editInputCell
          )}
          sx={slotStyles?.editInputCell}
          checked={Boolean(currentVal)}
          onChange={(e) => {
            onChangeEditValue(e.target.checked);
            onStopEdit({ id: node.id, field: col.field });
          }}
        />
      );
    }

    if (col.type === "singleSelect" && col.valueOptions) {
      const rawOpts =
        typeof col.valueOptions === "function"
          ? col.valueOptions({ row: node.row, field: col.field })
          : col.valueOptions;
      return (
        <Select
          size="small"
          fullWidth
          autoFocus
          open
          className={joinGridClasses(
            omniGridClasses.editInputCell,
            "MuiDataGrid-editInputCell",
            classes?.editInputCell
          )}
          sx={slotStyles?.editInputCell}
          value={currentVal ?? ""}
          onChange={(e) => {
            onChangeEditValue(e.target.value);
            onStopEdit({ id: node.id, field: col.field });
          }}
          onClose={() =>
            onStopEdit({
              id: node.id,
              field: col.field,
              ignoreModifications: true,
            })
          }
        >
          {rawOpts.map((opt) => {
            const val = typeof opt === "object" ? opt.value : opt;
            const label = typeof opt === "object" ? opt.label : String(opt);
            return (
              <MenuItem key={String(val)} value={val}>
                {label}
              </MenuItem>
            );
          })}
        </Select>
      );
    }

    return (
      <TextField
        size="small"
        variant="standard"
        fullWidth
        autoFocus
        className={joinGridClasses(
          omniGridClasses.editInputCell,
          "MuiDataGrid-editInputCell",
          classes?.editInputCell
        )}
        sx={slotStyles?.editInputCell}
        type={
          col.type === "number"
            ? "number"
            : col.type === "date"
              ? "date"
              : "text"
        }
        value={currentVal ?? ""}
        onChange={(e) => onChangeEditValue(e.target.value)}
        onBlur={() => onStopEdit({ id: node.id, field: col.field })}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onStopEdit({ id: node.id, field: col.field });
          } else if (e.key === "Escape") {
            e.preventDefault();
            onStopEdit({
              id: node.id,
              field: col.field,
              ignoreModifications: true,
            });
          }
        }}
      />
    );
  };

  const showSyntheticCheckbox = checkboxSelection && !hasCheckboxColumn;
  const leadingColOffset = (showSyntheticCheckbox ? 1 : 0) + (hasDetailPanel ? 1 : 0);
  const CellComponent = (CellSlot ?? GridCell) as React.ComponentType<GridCellProps<R>>;

  const paperBg = theme.palette.background.paper;
  const hoverTint = theme.palette.action.hover;
  const selectedTint = theme.palette.action.selected;
  const normalTintImage = isSelected
    ? `linear-gradient(${selectedTint}, ${selectedTint})`
    : isGroup || isPinned
      ? `linear-gradient(${hoverTint}, ${hoverTint})`
      : "none";
  const hoverTintImage = `linear-gradient(${
    isSelected ? selectedTint : hoverTint
  }, ${isSelected ? selectedTint : hoverTint})`;

  return (
    <>
      <Stack
        direction="row"
        role="row"
        aria-rowindex={rowIndex}
        aria-selected={Boolean(isSelected)}
        data-id={String(node.id)}
        className={joinGridClasses(
          omniGridClasses.row,
          "MuiDataGrid-row",
          classes?.row,
          isSelected && omniGridClasses.rowSelected,
          isSelected && classes?.rowSelected,
          isGroup && omniGridClasses.rowGroup,
          isGroup && classes?.rowGroup,
          node.type === "pinnedTop" && omniGridClasses.rowPinnedTop,
          node.type === "pinnedTop" && classes?.rowPinnedTop,
          node.type === "pinnedBottom" && omniGridClasses.rowPinnedBottom,
          node.type === "pinnedBottom" && classes?.rowPinnedBottom,
          extraRowClass
        )}
        onClick={(e) => {
          if (!isGroup && onRowClick) onRowClick(rowParams, e);
        }}
        onDoubleClick={(e) => {
          if (!isGroup && onRowDoubleClick) onRowDoubleClick(rowParams, e);
        }}
        sx={[
          {
            minWidth: totalWidth,
            height: rowHeight,
            alignItems: "stretch",
            backgroundColor: paperBg,
            backgroundImage: normalTintImage,
            fontWeight: isGroup || isPinned ? 600 : 400,
            "&:hover": {
              backgroundColor: paperBg,
              backgroundImage: hoverTintImage,
              "& .omni-sticky-cell": {
                backgroundColor: paperBg,
                backgroundImage: hoverTintImage,
              },
            },
          },
          ...(slotStyles?.row ?? []),
        ]}
      >
        {showSyntheticCheckbox && (
          <Box
            role="gridcell"
            aria-colindex={1}
            aria-selected={Boolean(isSelected)}
            className={joinGridClasses(
              "omni-sticky-cell",
              omniGridClasses.cell,
              "MuiDataGrid-cell",
              classes?.cell,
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
                zIndex: 2,
                backgroundColor: paperBg,
                backgroundImage: normalTintImage,
                borderBottom: 1,
                borderRight: showCellVerticalBorder ? 1 : 0,
                borderColor: "divider",
                boxSizing: "border-box",
              },
              ...(slotStyles?.cell ?? []),
              ...(slotStyles?.cellCheckbox ?? []),
            ]}
            onClick={(e) => e.stopPropagation()}
          >
            {!isGroup && (
              <Checkbox
                size="small"
                className={joinGridClasses(
                  omniGridClasses.checkboxInput,
                  classes?.checkboxInput
                )}
                checked={isSelected}
                disabled={!isSelectable}
                onChange={(e) => onToggleSelectRow(node.id, e.target.checked)}
                slotProps={{ input: { "aria-label": `Select row ${node.id}` } }}
              />
            )}
          </Box>
        )}

        {hasDetailPanel && (
          <Box
            role="gridcell"
            aria-colindex={showSyntheticCheckbox ? 2 : 1}
            className="omni-sticky-cell"
            sx={{
              width: DETAIL_TOGGLE_COL_WIDTH,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "sticky",
              left: showSyntheticCheckbox ? CHECKBOX_COL_WIDTH : 0,
              zIndex: 2,
              backgroundColor: paperBg,
              backgroundImage: normalTintImage,
              borderBottom: 1,
              borderRight: showCellVerticalBorder ? 1 : 0,
              borderColor: "divider",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {!isGroup && (
              <IconButton
                size="small"
                color="default"
                aria-label="Toggle detail panel"
                onClick={() => onToggleDetailPanel(node.id)}
              >
                {isDetailExpanded ? (
                  <KeyboardArrowDownIcon fontSize="small" />
                ) : (
                  <KeyboardArrowRightIcon fontSize="small" />
                )}
              </IconButton>
            )}
          </Box>
        )}

        {layouts.map((layout, layoutIdx) => {
          const { colDef: col, width, pinnedSide, stickyOffset } = layout;
          const isCheckCol = col.field === GRID_CHECKBOX_SELECTION_FIELD;
          const isEditing =
            !isCheckCol &&
            editingCell?.id === node.id &&
            editingCell?.field === col.field;
          const isTreeGroupCol = col.field === "__tree_data_group__";

          const rawVal = isTreeGroupCol
            ? (node.groupingKey ?? "")
            : isCheckCol
              ? isSelected
              : getCellValue(node.row, col);
          const formatted = isTreeGroupCol
            ? String(rawVal)
            : isCheckCol
              ? ""
              : formatCellValue(rawVal, node.row, col);

          const isNumeric = col.type === "number";
          const align = col.align ?? (isNumeric ? "right" : isCheckCol ? "center" : "left");

          const isDefaultTabTarget =
            !focusedCell && rowIndex === 2 && layoutIdx === 0;

          const cellParams: GridCellParams<R> = {
            id: node.id,
            field: col.field,
            value: rawVal,
            formattedValue: formatted,
            row: node.row,
            colDef: col,
            isEditable: !isCheckCol && Boolean(col.editable),
            hasFocus:
              focusedCell?.id === node.id && focusedCell?.field === col.field,
            tabIndex:
              (focusedCell?.id === node.id && focusedCell?.field === col.field) ||
              isDefaultTabTarget
                ? 0
                : -1,
          };

          const canEdit =
            !isGroup &&
            !isCheckCol &&
            col.editable === true &&
            (!isCellEditable || isCellEditable(cellParams));

          const isCellSelected = Boolean(
            cellSelection && cellSelectionModel[node.id]?.[col.field]
          );
          const isFocused = cellParams.hasFocus;

          const pinShadow =
            theme.palette.mode === "dark"
              ? "rgba(0,0,0,0.55)"
              : "rgba(0,0,0,0.12)";
          const stickySx =
            pinnedSide !== null
              ? {
                  position: "sticky" as const,
                  ...(pinnedSide === "left"
                    ? { left: stickyOffset }
                    : { right: stickyOffset }),
                  zIndex: 2,
                  backgroundColor: paperBg,
                  backgroundImage: normalTintImage,
                  boxShadow:
                    pinnedSide === "left"
                      ? `2px 0 4px -2px ${pinShadow}`
                      : `-2px 0 4px -2px ${pinShadow}`,
                }
              : {};

          const extraCellClass = getCellClassName
            ? getCellClassName(cellParams)
            : "";
          const colCellClass =
            typeof col.cellClassName === "function"
              ? col.cellClassName(cellParams)
              : col.cellClassName;

          // Aggregation value for group rows
          const aggVal = isGroup
            ? node.aggregatedValues?.[col.field]
            : undefined;
          const aggFnName = aggregationModel?.[col.field];
          const aggFn = aggFnName
            ? ({
                ...BUILTIN_AGGREGATION_FUNCTIONS,
                ...aggregationFunctions,
              })[aggFnName]
            : undefined;

          const defaultContent = isCheckCol ? (
            !isGroup ? (
              <Checkbox
                size="small"
                className={joinGridClasses(
                  omniGridClasses.checkboxInput,
                  classes?.checkboxInput
                )}
                checked={isSelected}
                disabled={!isSelectable}
                onChange={(e) => onToggleSelectRow(node.id, e.target.checked)}
                onClick={(e) => e.stopPropagation()}
                slotProps={{ input: { "aria-label": `Select row ${node.id}` } }}
              />
            ) : null
          ) : isEditing ? (
            renderEditInput(col, editingCell.value)
          ) : isTreeGroupCol ? (
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                pl: node.depth * 2.5,
                minWidth: 0,
                width: "100%",
                alignItems: "center",
              }}
            >
              {isGroup ? (
                <IconButton
                  size="small"
                  color="default"
                  aria-label={
                    node.isExpanded ? "Collapse group" : "Expand group"
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleRowExpansion(node.id);
                  }}
                  sx={{ p: 0.25 }}
                >
                  {node.isExpanded ? (
                    <KeyboardArrowDownIcon fontSize="small" />
                  ) : (
                    <KeyboardArrowRightIcon fontSize="small" />
                  )}
                </IconButton>
              ) : (
                <Box sx={{ width: 22, flexShrink: 0 }} />
              )}
              <Typography
                variant="body2"
                noWrap
                sx={{ fontWeight: isGroup ? 600 : 400 }}
              >
                {node.groupingKey}
                {isGroup && node.descendantCount !== undefined
                  ? ` (${node.descendantCount})`
                  : ""}
              </Typography>
            </Stack>
          ) : isGroup ? (
            aggVal !== undefined && aggVal !== null ? (
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                {aggFn?.valueFormatter
                  ? aggFn.valueFormatter(aggVal)
                  : String(aggVal)}
              </Typography>
            ) : null
          ) : col.renderCell ? (
            col.renderCell({ ...cellParams, api })
          ) : col.type === "actions" && col.getActions ? (
            <Stack direction="row" spacing={0.5}>
              {col.getActions(rowParams)}
            </Stack>
          ) : col.type === "boolean" ? (
            rawVal ? (
              <CheckIcon fontSize="small" color="success" />
            ) : (
              <CloseIcon fontSize="small" color="disabled" />
            )
          ) : (
            <Typography variant="body2" noWrap title={formatted}>
              {formatted}
            </Typography>
          );

          const colIndex = leadingColOffset + layoutIdx;

          return (
            <CellComponent
              key={col.field}
              {...cellSlotProps}
              rowId={node.id}
              column={col}
              row={node.row}
              field={col.field}
              width={width}
              colIndex={colIndex}
              rowIndex={rowIndex}
              value={rawVal}
              formattedValue={formatted}
              align={align}
              isEditable={canEdit}
              hasFocus={isFocused}
              tabIndex={cellParams.tabIndex}
              isSelected={cellSelection ? isCellSelected : isSelected}
              showRightBorder={showCellVerticalBorder}
              className={joinGridClasses(
                pinnedSide !== null && "omni-sticky-cell",
                classes?.cell,
                isCheckCol && classes?.cellCheckbox,
                isFocused && classes?.cellFocused,
                isCellSelected && omniGridClasses.cellSelected,
                isCellSelected && classes?.cellSelected,
                isEditing && omniGridClasses.cellEditing,
                isEditing && classes?.cellEditing,
                pinnedSide === "left" && omniGridClasses.cellPinnedLeft,
                pinnedSide === "left" && classes?.cellPinnedLeft,
                pinnedSide === "right" && omniGridClasses.cellPinnedRight,
                pinnedSide === "right" && classes?.cellPinnedRight,
                colCellClass,
                extraCellClass
              )}
              sx={[
                {
                  outline: isFocused
                    ? `2px solid ${theme.palette.primary.main}`
                    : undefined,
                  ...stickySx,
                  ...(isCellSelected
                    ? {
                        backgroundColor: theme.palette.primary.main,
                        backgroundImage: "none",
                        color: theme.palette.primary.contrastText,
                      }
                    : {}),
                },
                ...(slotStyles?.cell ?? []),
                ...(isCheckCol ? (slotStyles?.cellCheckbox ?? []) : []),
                ...(cellSlotProps?.sx
                  ? Array.isArray(cellSlotProps.sx)
                    ? cellSlotProps.sx
                    : [cellSlotProps.sx]
                  : []),
              ]}
              onMouseDown={(e) => onCellMouseDown(node.id, col.field, e)}
              onMouseEnter={() => onCellMouseEnter(node.id, col.field)}
              onContextMenu={(e) => onContextMenuCell?.(e, node.id, col.field)}
              onClick={(e) => {
                if (isCheckCol) e.stopPropagation();
                onCellClick?.(cellParams, e);
              }}
              onDoubleClick={(e) => {
                onCellDoubleClick?.(cellParams, e);
                if (canEdit) {
                  onStartEdit({ id: node.id, field: col.field });
                }
              }}
            >
              {defaultContent}
            </CellComponent>
          );
        })}
      </Stack>

      {/* Master-Detail Panel */}
      {hasDetailPanel && !isGroup && getDetailPanelContent && (
        <Collapse in={isDetailExpanded} unmountOnExit>
          <Box
            className={joinGridClasses(
              omniGridClasses.detailPanel,
              classes?.detailPanel
            )}
            sx={{
              p: 2,
              borderBottom: 1,
              borderColor: "divider",
              bgcolor: "background.default",
              minWidth: totalWidth,
            }}
          >
            {getDetailPanelContent(rowParams)}
          </Box>
        </Collapse>
      )}
    </>
  );
}
