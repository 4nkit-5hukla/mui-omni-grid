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
import {
  joinGridClasses,
  omniGridClasses,
  type OmniGridClasses,
} from "../engine/classes";
import { BUILTIN_AGGREGATION_FUNCTIONS } from "../engine/operators";
import { formatCellValue, getCellValue } from "../engine/pipeline";
import type {
  GridAggregationFunction,
  GridAggregationModel,
  GridApi,
  GridCellCoordinates,
  GridCellParams,
  GridCellSelectionModel,
  GridColDef,
  GridRowId,
  GridRowNode,
  GridRowParams,
  GridValidRowModel,
} from "../engine/types";
import type { EditingCellState } from "../engine/useGridEngine";
import {
  CHECKBOX_COL_WIDTH,
  DETAIL_TOGGLE_COL_WIDTH,
  type ResolvedColumnLayout,
} from "./layoutHelpers";

export interface GridRowProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  node: GridRowNode<R>;
  layouts: readonly ResolvedColumnLayout<R>[];
  allColumns: readonly GridColDef<R>[];
  totalWidth: number;
  rowHeight: number;
  api: GridApi;
  checkboxSelection?: boolean;
  isSelected: boolean;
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
}

export function GridRow<R extends GridValidRowModel = GridValidRowModel>({
  node,
  layouts,
  allColumns,
  totalWidth,
  rowHeight,
  api,
  checkboxSelection = false,
  isSelected,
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

  return (
    <Box
      className={joinGridClasses(
        omniGridClasses.row,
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
    >
      <Stack
        direction="row"
        role="row"
        aria-selected={isSelected}
        onClick={(e) => {
          if (!isGroup && onRowClick) onRowClick(rowParams, e);
        }}
        onDoubleClick={(e) => {
          if (!isGroup && onRowDoubleClick) onRowDoubleClick(rowParams, e);
        }}
        sx={{
          minWidth: totalWidth,
          height: rowHeight,
          alignItems: "stretch",
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: isSelected
            ? "action.selected"
            : isGroup || isPinned
              ? "action.hover"
              : "background.paper",
          fontWeight: isGroup || isPinned ? 600 : 400,
          "&:hover": {
            bgcolor: isSelected ? "action.selected" : "action.hover",
          },
        }}
      >
        {checkboxSelection && (
          <Box
            role="gridcell"
            sx={{
              width: CHECKBOX_COL_WIDTH,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "sticky",
              left: 0,
              zIndex: 2,
              bgcolor: "inherit",
              borderRight: showCellVerticalBorder ? 1 : 0,
              borderColor: "divider",
            }}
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
                onChange={(e) => onToggleSelectRow(node.id, e.target.checked)}
                inputProps={{ "aria-label": `Select row ${node.id}` }}
              />
            )}
          </Box>
        )}

        {hasDetailPanel && (
          <Box
            role="gridcell"
            sx={{
              width: DETAIL_TOGGLE_COL_WIDTH,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "sticky",
              left: checkboxSelection ? CHECKBOX_COL_WIDTH : 0,
              zIndex: 2,
              bgcolor: "inherit",
              borderRight: showCellVerticalBorder ? 1 : 0,
              borderColor: "divider",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {!isGroup && (
              <IconButton
                size="small"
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

        {layouts.map((layout) => {
          const { colDef: col, width, pinnedSide, stickyOffset } = layout;
          const isEditing =
            editingCell?.id === node.id && editingCell?.field === col.field;
          const isTreeGroupCol = col.field === "__tree_data_group__";

          const rawVal = isTreeGroupCol
            ? (node.groupingKey ?? "")
            : getCellValue(node.row, col);
          const formatted = isTreeGroupCol
            ? String(rawVal)
            : formatCellValue(rawVal, node.row, col);

          const isNumeric = col.type === "number";
          const align = col.align ?? (isNumeric ? "right" : "left");

          const cellParams: GridCellParams<R> = {
            id: node.id,
            field: col.field,
            value: rawVal,
            formattedValue: formatted,
            row: node.row,
            colDef: col,
            isEditable: Boolean(col.editable),
            hasFocus:
              focusedCell?.id === node.id && focusedCell?.field === col.field,
            tabIndex:
              focusedCell?.id === node.id && focusedCell?.field === col.field
                ? 0
                : -1,
          };

          const canEdit =
            !isGroup &&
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
                  bgcolor: isSelected
                    ? theme.palette.action.selected
                    : theme.palette.background.paper,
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

          return (
            <Box
              key={col.field}
              role="gridcell"
              className={joinGridClasses(
                omniGridClasses.cell,
                classes?.cell,
                isFocused && omniGridClasses.cellFocused,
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
              onMouseDown={(e) => onCellMouseDown(node.id, col.field, e)}
              onMouseEnter={() => onCellMouseEnter(node.id, col.field)}
              onContextMenu={(e) => onContextMenuCell?.(e, node.id, col.field)}
              onClick={(e) => onCellClick?.(cellParams, e)}
              onDoubleClick={(e) => {
                onCellDoubleClick?.(cellParams, e);
                if (canEdit) {
                  onStartEdit({ id: node.id, field: col.field });
                }
              }}
              sx={{
                width,
                flexShrink: 0,
                px: 1.5,
                display: "flex",
                alignItems: "center",
                justifyContent:
                  align === "right"
                    ? "flex-end"
                    : align === "center"
                      ? "center"
                      : "flex-start",
                overflow: "hidden",
                borderRight: showCellVerticalBorder ? 1 : 0,
                borderColor: "divider",
                outline: isFocused
                  ? `2px solid ${theme.palette.primary.main}`
                  : undefined,
                outlineOffset: "-2px",
                bgcolor: isCellSelected ? "primary.main" : undefined,
                color: isCellSelected ? "primary.contrastText" : undefined,
                ...stickySx,
              }}
            >
              {isEditing ? (
                renderEditInput(col, editingCell.value)
              ) : isTreeGroupCol ? (
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  sx={{ pl: node.depth * 2.5, minWidth: 0, width: "100%" }}
                >
                  {isGroup ? (
                    <IconButton
                      size="small"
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
                  <Typography variant="body2" fontWeight={isGroup ? 600 : 400} noWrap>
                    {node.groupingKey}
                    {isGroup && node.descendantCount !== undefined
                      ? ` (${node.descendantCount})`
                      : ""}
                  </Typography>
                </Stack>
              ) : isGroup ? (
                aggVal !== undefined && aggVal !== null ? (
                  <Typography variant="body2" fontWeight={600} noWrap>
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
              )}
            </Box>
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
    </Box>
  );
}
