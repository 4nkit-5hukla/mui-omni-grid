import { Box } from "@mui/material";
import { GRID_CHECKBOX_SELECTION_FIELD } from "../engine/checkboxColumn";
import { joinGridClasses, omniGridClasses } from "../engine/classes";
import type { GridCellProps, GridValidRowModel } from "../engine/types";

/**
 * Default Data Grid cell slot component mirroring MUI X's `GridCell` shape.
 * Custom `slots.cell` implementations can wrap or replace children via
 * `<GridCell {...props}>...</GridCell>`.
 */
export function GridCell<R extends GridValidRowModel = GridValidRowModel>({
  rowId,
  column,
  row: _row,
  field,
  width,
  colIndex,
  rowIndex,
  value: _value,
  formattedValue: _formattedValue,
  align: propAlign,
  isEditable: _isEditable,
  hasFocus,
  tabIndex = -1,
  isSelected,
  showRightBorder,
  className,
  style,
  sx,
  children,
  onMouseDown,
  onMouseEnter,
  onContextMenu,
  onClick,
  onDoubleClick,
}: GridCellProps<R>) {
  const isNumeric = column.type === "number";
  const align = propAlign ?? column.align ?? (isNumeric ? "right" : "left");
  const displayMode = column.display ?? "flex";
  const isCheckCol = field === GRID_CHECKBOX_SELECTION_FIELD;

  return (
    <Box
      role="gridcell"
      aria-colindex={colIndex + 1}
      aria-selected={isSelected}
      data-field={field}
      data-colindex={colIndex}
      data-rowindex={rowIndex}
      data-rowid={String(rowId)}
      tabIndex={tabIndex}
      className={joinGridClasses(
        omniGridClasses.cell,
        "MuiDataGrid-cell",
        isCheckCol && omniGridClasses.cellCheckbox,
        isCheckCol && "MuiDataGrid-cellCheckbox",
        hasFocus && omniGridClasses.cellFocused,
        className
      )}
      style={style}
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      onContextMenu={onContextMenu}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      sx={[
        {
          width,
          flexShrink: 0,
          px: isCheckCol ? 0 : 1.5,
          display: displayMode,
          ...(displayMode === "flex"
            ? {
                alignItems: "center",
                justifyContent:
                  align === "right"
                    ? "flex-end"
                    : align === "center"
                      ? "center"
                      : "flex-start",
              }
            : {
                textAlign: align,
                lineHeight: "normal",
                py: 1,
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }),
          overflow: "hidden",
          borderBottom: 1,
          borderRight: showRightBorder ? 1 : 0,
          borderColor: "divider",
          boxSizing: "border-box",
          outlineOffset: "-2px",
          "&:focus-visible": {
            outline: "2px solid currentColor",
            outlineOffset: "-2px",
          },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </Box>
  );
}
