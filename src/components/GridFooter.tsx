import React from "react";
import { Box, Stack, TablePagination, Typography } from "@mui/material";
import { joinGridClasses, omniGridClasses, type OmniGridClasses } from "../engine/classes";
import { BUILTIN_AGGREGATION_FUNCTIONS } from "../engine/operators";
import type { OmniGridSlotStyles } from "../engine/themeOverrides";
import type {
  GridAggregationFunction,
  GridAggregationModel,
  GridColDef,
  GridPaginationModel,
  GridValidRowModel,
} from "../engine/types";

export interface GridFooterProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  totalRowCount: number;
  selectedCount: number;
  pagination: boolean;
  paginationModel: GridPaginationModel;
  onPaginationModelChange: (model: GridPaginationModel) => void;
  pageSizeOptions?: number[];
  hideFooterPagination?: boolean;
  hideFooterSelectedRowCount?: boolean;
  aggregationModel?: GridAggregationModel;
  aggregationFunctions?: Record<string, GridAggregationFunction>;
  footerAggregations?: Record<string, any>;
  columns: readonly GridColDef<R>[];
  PaginationSlot?: React.ComponentType<any> | null;
  paginationSlotProps?: Record<string, any>;
  classes?: Partial<OmniGridClasses>;
  slotStyles?: OmniGridSlotStyles;
}

export function GridFooter<
  R extends GridValidRowModel = GridValidRowModel,
>({
  totalRowCount,
  selectedCount,
  pagination,
  paginationModel,
  onPaginationModelChange,
  pageSizeOptions = [10, 25, 50, 100],
  hideFooterPagination = false,
  hideFooterSelectedRowCount = false,
  aggregationModel,
  aggregationFunctions,
  footerAggregations,
  columns,
  PaginationSlot,
  paginationSlotProps,
  classes,
  slotStyles,
}: GridFooterProps<R>) {
  const aggEntries = Object.entries(footerAggregations ?? {});
  const registry = { ...BUILTIN_AGGREGATION_FUNCTIONS, ...aggregationFunctions };

  return (
    <Box
      className={joinGridClasses(
        omniGridClasses.footerContainer,
        "MuiDataGrid-footerContainer",
        classes?.footerContainer
      )}
      sx={[
        {
          borderTop: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
        },
        ...(slotStyles?.footerContainer ?? []),
      ]}
    >
      {aggEntries.length > 0 && (
        <Stack
          className={joinGridClasses(
            omniGridClasses.aggregationSummary,
            classes?.aggregationSummary
          )}
          direction="row"
          spacing={2}
          sx={{
            px: 2,
            py: 0.75,
            flexWrap: "wrap",
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "action.hover",
          }}
        >
          {aggEntries.map(([field, val]) => {
            const col = columns.find((c) => c.field === field);
            const fnName = aggregationModel?.[field] ?? "";
            const fn = registry[fnName];
            const formatted = fn?.valueFormatter
              ? fn.valueFormatter(val)
              : val !== null && val !== undefined
                ? String(val)
                : "—";
            return (
              <Typography key={field} variant="caption" color="text.secondary">
                <strong>{col?.headerName ?? field}</strong> ({fn?.label ?? fnName}):{" "}
                <Box component="span" sx={{ color: "text.primary", fontWeight: 600 }}>
                  {formatted}
                </Box>
              </Typography>
            );
          })}
        </Stack>
      )}

      <Stack
        direction="row"
        sx={{
          px: { xs: 1, sm: 2 },
          minHeight: 52,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box
          className={joinGridClasses(
            omniGridClasses.selectedRowCount,
            "MuiDataGrid-selectedRowCount",
            classes?.selectedRowCount
          )}
          sx={slotStyles?.selectedRowCount}
        >
          {!hideFooterSelectedRowCount && selectedCount > 0 && (
            <Typography variant="body2" color="text.secondary">
              {selectedCount} {selectedCount === 1 ? "row" : "rows"} selected
            </Typography>
          )}
        </Box>

        {pagination && !hideFooterPagination && (
          PaginationSlot ? (
            <PaginationSlot {...paginationSlotProps} />
          ) : (
            <TablePagination
              component="div"
              count={totalRowCount}
              page={paginationModel.page}
              rowsPerPage={paginationModel.pageSize}
              rowsPerPageOptions={pageSizeOptions}
              onPageChange={(_, newPage) =>
                onPaginationModelChange({ ...paginationModel, page: newPage })
              }
              onRowsPerPageChange={(e) =>
                onPaginationModelChange({
                  page: 0,
                  pageSize: parseInt(e.target.value, 10),
                })
              }
              sx={{
                maxWidth: "100%",
                "& .MuiTablePagination-toolbar": {
                  flexWrap: "wrap",
                  justifyContent: "flex-end",
                  px: { xs: 0.5, sm: 1 },
                },
              }}
            />
          )
        )}
      </Stack>
    </Box>
  );
}
