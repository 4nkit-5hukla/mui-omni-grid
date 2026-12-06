import React from "react";
import { Divider, Menu, MenuItem } from "@mui/material";
import { DEFAULT_GRID_LOCALE_TEXT } from "../engine/localeText";
import type {
  GridColumnMenuItemProps,
  GridColumnMenuProps,
  GridValidRowModel,
} from "../engine/types";

export function GridColumnMenuPinningItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  pinnedSide,
  onPinColumn,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <>
      {pinnedSide !== "left" && (
        <MenuItem
          onClick={(e) => {
            onPinColumn?.(colDef.field, "left");
            onClick?.(e);
          }}
        >
          {localeText.pinToLeft}
        </MenuItem>
      )}
      {pinnedSide !== "right" && (
        <MenuItem
          onClick={(e) => {
            onPinColumn?.(colDef.field, "right");
            onClick?.(e);
          }}
        >
          {localeText.pinToRight}
        </MenuItem>
      )}
      {pinnedSide !== null && pinnedSide !== undefined && (
        <MenuItem
          onClick={(e) => {
            onPinColumn?.(colDef.field, null);
            onClick?.(e);
          }}
        >
          {localeText.unpin}
        </MenuItem>
      )}
    </>
  );
}

export function GridColumnMenuFilterItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  onShowFilterPanel,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <MenuItem
      onClick={(e) => {
        onShowFilterPanel?.(colDef.field);
        onClick?.(e);
      }}
    >
      {localeText.columnMenuFilter}
    </MenuItem>
  );
}

export function GridColumnMenuHideItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  onHideColumn,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <MenuItem
      onClick={(e) => {
        onHideColumn?.(colDef.field);
        onClick?.(e);
      }}
    >
      {localeText.columnMenuHideColumn}
    </MenuItem>
  );
}

export function GridColumnMenuManageColumnsItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  onShowColumnsPanel,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <MenuItem
      onClick={(e) => {
        onShowColumnsPanel?.();
        onClick?.(e);
      }}
    >
      {localeText.columnMenuManageColumns}
    </MenuItem>
  );
}

export function GridColumnMenuColumnsItem<
  R extends GridValidRowModel = GridValidRowModel,
>(props: GridColumnMenuItemProps<R> & {
  showHide?: boolean;
  showManage?: boolean;
  HideItemSlot?: React.ComponentType<GridColumnMenuItemProps<R>> | null;
  ManageItemSlot?: React.ComponentType<GridColumnMenuItemProps<R>> | null;
}) {
  const {
    showHide = true,
    showManage = true,
    HideItemSlot = GridColumnMenuHideItem,
    ManageItemSlot = GridColumnMenuManageColumnsItem,
    ...rest
  } = props;

  return (
    <>
      {showHide && HideItemSlot && <HideItemSlot {...rest} />}
      {showManage && ManageItemSlot && <ManageItemSlot {...rest} />}
    </>
  );
}

export function GridColumnMenuSortItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  sortDirection,
  onSortModelChange,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <>
      {sortDirection !== "asc" && (
        <MenuItem
          onClick={(e) => {
            onSortModelChange?.([{ field: colDef.field, sort: "asc" }]);
            onClick?.(e);
          }}
        >
          {localeText.columnMenuSortAsc}
        </MenuItem>
      )}
      {sortDirection !== "desc" && (
        <MenuItem
          onClick={(e) => {
            onSortModelChange?.([{ field: colDef.field, sort: "desc" }]);
            onClick?.(e);
          }}
        >
          {localeText.columnMenuSortDesc}
        </MenuItem>
      )}
      {sortDirection && (
        <MenuItem
          onClick={(e) => {
            onSortModelChange?.([]);
            onClick?.(e);
          }}
        >
          {localeText.columnMenuUnsort}
        </MenuItem>
      )}
    </>
  );
}

export function GridColumnMenuGroupingItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  rowGroupingModel = [],
  onRowGroupingModelChange,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  const f = colDef.field;
  const colName = colDef.headerName ?? f;
  const isGrouped = rowGroupingModel.includes(f);
  const label = isGrouped
    ? localeText.unGroupColumn(colName)
    : localeText.groupColumn(colName);

  return (
    <MenuItem
      onClick={(e) => {
        const next = isGrouped
          ? rowGroupingModel.filter((x) => x !== f)
          : [...rowGroupingModel, f];
        onRowGroupingModelChange?.(next);
        onClick?.(e);
      }}
    >
      {label}
    </MenuItem>
  );
}

export function GridColumnMenuAggregationItem<
  R extends GridValidRowModel = GridValidRowModel,
>({
  colDef,
  aggregationModel = {},
  onAggregationModelChange,
  onClick,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
}: GridColumnMenuItemProps<R>) {
  return (
    <>
      <MenuItem
        onClick={(e) => {
          onAggregationModelChange?.({
            ...aggregationModel,
            [colDef.field]: "sum",
          });
          onClick?.(e);
        }}
      >
        {localeText.aggregationMenuItemHeader}: {localeText.aggregationFunctionLabelSum}
      </MenuItem>
      <MenuItem
        onClick={(e) => {
          onAggregationModelChange?.({
            ...aggregationModel,
            [colDef.field]: "avg",
          });
          onClick?.(e);
        }}
      >
        {localeText.aggregationMenuItemHeader}: {localeText.aggregationFunctionLabelAvg}
      </MenuItem>
    </>
  );
}

/**
 * Customizable column menu mirroring MUI X `GridColumnMenu` slot behavior.
 * Supports `slots={{ columnMenuPinningItem: null, columnMenuFilterItem: null, ... }}`.
 */
export function GridColumnMenu<
  R extends GridValidRowModel = GridValidRowModel,
>({
  open,
  anchorEl,
  colDef,
  onClose,
  pinnedColumns,
  disableColumnPinning = false,
  onPinColumn,
  disableColumnFilter = false,
  onShowFilterPanel,
  onHideColumn,
  disableColumnSelector = false,
  onShowColumnsPanel,
  sortModel = [],
  disableColumnSorting = false,
  onSortModelChange,
  rowGroupingEnabled = false,
  disableRowGrouping = false,
  rowGroupingModel = [],
  onRowGroupingModelChange,
  aggregationEnabled = false,
  disableAggregation = false,
  aggregationModel = {},
  onAggregationModelChange,
  localeText = DEFAULT_GRID_LOCALE_TEXT,
  slots,
  slotProps,
}: GridColumnMenuProps<R>) {
  if (!colDef) {
    return (
      <Menu open={false} anchorEl={null} onClose={onClose} />
    );
  }

  const pinnedSide = pinnedColumns?.left?.includes(colDef.field)
    ? "left"
    : pinnedColumns?.right?.includes(colDef.field)
      ? "right"
      : null;
  const sortDirection = sortModel.find((s) => s.field === colDef.field)?.sort;

  const PinningSlot =
    slots?.columnMenuPinningItem === null
      ? null
      : (slots?.columnMenuPinningItem ?? GridColumnMenuPinningItem);
  const FilterSlot =
    slots?.columnMenuFilterItem === null
      ? null
      : (slots?.columnMenuFilterItem ?? GridColumnMenuFilterItem);
  const ColumnsSlot =
    slots?.columnMenuColumnsItem === null
      ? null
      : (slots?.columnMenuColumnsItem ?? GridColumnMenuColumnsItem);
  const SortSlot =
    slots?.columnMenuSortItem === null
      ? null
      : (slots?.columnMenuSortItem ?? GridColumnMenuSortItem);
  const GroupingSlot =
    slots?.columnMenuGroupingItem === null
      ? null
      : (slots?.columnMenuGroupingItem ?? GridColumnMenuGroupingItem);
  const AggregationSlot =
    slots?.columnMenuAggregationItem === null
      ? null
      : (slots?.columnMenuAggregationItem ?? GridColumnMenuAggregationItem);

  const showPinning =
    Boolean(PinningSlot) && !disableColumnPinning && colDef.pinnable !== false;
  const showFilter =
    Boolean(FilterSlot) && !disableColumnFilter && colDef.filterable !== false;
  const showHide =
    slots?.columnMenuHideItem !== null && colDef.hideable !== false;
  const showManage =
    slots?.columnMenuManageColumnsItem !== null && !disableColumnSelector;
  const showColumnsSection = Boolean(ColumnsSlot) && (showHide || showManage);
  const showSort =
    Boolean(SortSlot) && !disableColumnSorting && colDef.sortable !== false;
  const showGrouping =
    Boolean(GroupingSlot) &&
    rowGroupingEnabled &&
    !disableRowGrouping &&
    colDef.groupable !== false;
  const showAggregation =
    Boolean(AggregationSlot) &&
    aggregationEnabled &&
    !disableAggregation &&
    colDef.type === "number" &&
    colDef.aggregable !== false;

  const hasPostPinItems =
    showFilter || showColumnsSection || showSort || showGrouping || showAggregation;

  const commonItemProps: GridColumnMenuItemProps<R> = {
    colDef,
    pinnedSide,
    sortDirection,
    onPinColumn,
    onShowFilterPanel,
    onHideColumn,
    onShowColumnsPanel,
    onSortModelChange,
    rowGroupingModel,
    onRowGroupingModelChange,
    aggregationModel,
    onAggregationModelChange,
    localeText,
    onClick: () => onClose(),
  };

  return (
    <Menu
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      aria-label={localeText.columnMenuLabel}
    >
      {showPinning && PinningSlot && (
        <PinningSlot
          {...commonItemProps}
          {...slotProps?.columnMenuPinningItem}
        />
      )}
      {showPinning && hasPostPinItems && <Divider />}

      {showFilter && FilterSlot && (
        <FilterSlot
          {...commonItemProps}
          {...slotProps?.columnMenuFilterItem}
        />
      )}

      {showColumnsSection && ColumnsSlot && (
        <ColumnsSlot
          {...commonItemProps}
          showHide={showHide}
          showManage={showManage}
          HideItemSlot={
            slots?.columnMenuHideItem === null
              ? null
              : (slots?.columnMenuHideItem ?? GridColumnMenuHideItem)
          }
          ManageItemSlot={
            slots?.columnMenuManageColumnsItem === null
              ? null
              : (slots?.columnMenuManageColumnsItem ?? GridColumnMenuManageColumnsItem)
          }
          {...slotProps?.columnMenuColumnsItem}
        />
      )}

      {showSort && SortSlot && (
        <>
          {(showFilter || showColumnsSection) && <Divider />}
          <SortSlot
            {...commonItemProps}
            {...slotProps?.columnMenuSortItem}
          />
        </>
      )}

      {(showGrouping || showAggregation) && (
        <>
          {(showFilter || showColumnsSection || showSort) && <Divider />}
          {showGrouping && GroupingSlot && (
            <GroupingSlot
              {...commonItemProps}
              {...slotProps?.columnMenuGroupingItem}
            />
          )}
          {showAggregation && AggregationSlot && (
            <AggregationSlot
              {...commonItemProps}
              {...slotProps?.columnMenuAggregationItem}
            />
          )}
        </>
      )}
    </Menu>
  );
}
