import { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Chip,
  InputAdornment,
  Menu,
  MenuItem,
  Popover,
  Stack,
  TextField,
} from "@mui/material";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import FilterListIcon from "@mui/icons-material/FilterList";
import DensityMediumIcon from "@mui/icons-material/DensityMedium";
import DownloadIcon from "@mui/icons-material/Download";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import { joinGridClasses, omniGridClasses, type OmniGridClasses } from "../engine/classes";
import type { OmniGridSlotStyles } from "../engine/themeOverrides";
import type {
  GridApi,
  GridColDef,
  GridColumnVisibilityModel,
  GridDensity,
  GridFilterModel,
  GridPinnedColumnFields,
  GridPinnedPosition,
  GridRowGroupingModel,
  GridValidRowModel,
} from "../engine/types";
import { GridColumnsPanel } from "./GridColumnsPanel";
import { GridFilterPanel } from "./GridFilterPanel";

export interface GridToolbarProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  api: GridApi;
  columns: readonly GridColDef<R>[];
  filterModel: GridFilterModel;
  onFilterModelChange: (model: GridFilterModel) => void;
  columnVisibilityModel: GridColumnVisibilityModel;
  onColumnVisibilityModelChange: (model: GridColumnVisibilityModel) => void;
  pinnedColumns: GridPinnedColumnFields;
  onPinColumn: (field: string, side: GridPinnedPosition | null) => void;
  density: GridDensity;
  onDensityChange: (density: GridDensity) => void;
  rowGroupingModel: GridRowGroupingModel;
  onRowGroupingModelChange: (model: GridRowGroupingModel) => void;
  disableColumnSelector?: boolean;
  disableColumnFilter?: boolean;
  disableColumnPinning?: boolean;
  showQuickFilter?: boolean;
  classes?: Partial<OmniGridClasses>;
  slotStyles?: OmniGridSlotStyles;
}

export function GridToolbar<
  R extends GridValidRowModel = GridValidRowModel,
>({
  api,
  columns,
  filterModel,
  onFilterModelChange,
  columnVisibilityModel,
  onColumnVisibilityModelChange,
  pinnedColumns,
  onPinColumn,
  density,
  onDensityChange,
  rowGroupingModel,
  onRowGroupingModelChange,
  disableColumnSelector = false,
  disableColumnFilter = false,
  disableColumnPinning = false,
  showQuickFilter = true,
  classes,
  slotStyles,
}: GridToolbarProps<R>) {
  const [colsAnchor, setColsAnchor] = useState<HTMLElement | null>(null);
  const [filterAnchor, setFilterAnchor] = useState<HTMLElement | null>(null);
  const [densityAnchor, setDensityAnchor] = useState<HTMLElement | null>(null);
  const [exportAnchor, setExportAnchor] = useState<HTMLElement | null>(null);

  const quickVal = (filterModel.quickFilterValues ?? []).join(" ");
  const activeFilterCount = filterModel.items?.length ?? 0;

  return (
    <Box
      className={joinGridClasses(
        omniGridClasses.toolbarContainer,
        "MuiDataGrid-toolbarContainer",
        classes?.toolbarContainer
      )}
      sx={[
        {
          px: 1.5,
          py: 1,
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
          bgcolor: "background.paper",
        },
        ...(slotStyles?.toolbarContainer ?? []),
      ]}
    >
      <Stack
        direction="row"
        spacing={0.5}
        sx={{ flexWrap: "wrap", alignItems: "center" }}
      >
        {!disableColumnSelector && (
          <Button
            size="small"
            variant="text"
            color="primary"
            startIcon={<ViewColumnIcon fontSize="small" />}
            onClick={(e) => setColsAnchor(e.currentTarget)}
          >
            Columns
          </Button>
        )}

        {!disableColumnFilter && (
          <Button
            size="small"
            variant="text"
            color="primary"
            startIcon={
              <Badge
                badgeContent={activeFilterCount}
                color="primary"
                invisible={activeFilterCount === 0}
              >
                <FilterListIcon fontSize="small" />
              </Badge>
            }
            onClick={(e) => setFilterAnchor(e.currentTarget)}
          >
            Filters
          </Button>
        )}

        <Button
          size="small"
          variant="text"
          color="primary"
          startIcon={<DensityMediumIcon fontSize="small" />}
          onClick={(e) => setDensityAnchor(e.currentTarget)}
        >
          Density
        </Button>

        <Button
          size="small"
          variant="text"
          color="primary"
          startIcon={<DownloadIcon fontSize="small" />}
          onClick={(e) => setExportAnchor(e.currentTarget)}
        >
          Export
        </Button>

        {rowGroupingModel.map((field) => {
          const col = columns.find((c) => c.field === field);
          return (
            <Chip
              key={field}
              size="small"
              variant="filled"
              color="default"
              label={`Group: ${col?.headerName ?? field}`}
              onDelete={() =>
                onRowGroupingModelChange(
                  rowGroupingModel.filter((f) => f !== field)
                )
              }
            />
          );
        })}
      </Stack>

      <Box sx={{ flex: 1 }} />

      {showQuickFilter && (
        <TextField
          size="small"
          variant="standard"
          placeholder="Search..."
          value={quickVal}
          onChange={(e) => {
            const tokens = e.target.value.split(/\s+/).filter(Boolean);
            onFilterModelChange({
              ...filterModel,
              quickFilterValues: tokens,
            });
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: quickVal ? (
                <InputAdornment position="end">
                  <ClearIcon
                    fontSize="small"
                    sx={{ cursor: "pointer" }}
                    onClick={() =>
                      onFilterModelChange({
                        ...filterModel,
                        quickFilterValues: [],
                      })
                    }
                  />
                </InputAdornment>
              ) : null,
            },
          }}
          sx={{ minWidth: 200 }}
        />
      )}

      {/* Columns Popover */}
      <Popover
        open={Boolean(colsAnchor)}
        anchorEl={colsAnchor}
        onClose={() => setColsAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <GridColumnsPanel
          columns={columns}
          columnVisibilityModel={columnVisibilityModel}
          onColumnVisibilityModelChange={onColumnVisibilityModelChange}
          pinnedColumns={pinnedColumns}
          onPinColumn={onPinColumn}
          disableColumnPinning={disableColumnPinning}
        />
      </Popover>

      {/* Filters Popover */}
      <Popover
        open={Boolean(filterAnchor)}
        anchorEl={filterAnchor}
        onClose={() => setFilterAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <GridFilterPanel
          columns={columns}
          filterModel={filterModel}
          onFilterModelChange={onFilterModelChange}
        />
      </Popover>

      {/* Density Menu */}
      <Menu
        open={Boolean(densityAnchor)}
        anchorEl={densityAnchor}
        onClose={() => setDensityAnchor(null)}
      >
        {(["compact", "standard", "comfortable"] as GridDensity[]).map((d) => (
          <MenuItem
            key={d}
            selected={density === d}
            onClick={() => {
              onDensityChange(d);
              setDensityAnchor(null);
            }}
          >
            {d.charAt(0).toUpperCase() + d.slice(1)}
          </MenuItem>
        ))}
      </Menu>

      {/* Export Menu */}
      <Menu
        open={Boolean(exportAnchor)}
        anchorEl={exportAnchor}
        onClose={() => setExportAnchor(null)}
      >
        <MenuItem
          onClick={() => {
            api.exportDataAsCsv();
            setExportAnchor(null);
          }}
        >
          Download as CSV
        </MenuItem>
        <MenuItem
          onClick={() => {
            api.exportDataAsExcel();
            setExportAnchor(null);
          }}
        >
          Download as Excel (.xlsx)
        </MenuItem>
        <MenuItem
          onClick={() => {
            api.exportDataAsPrint();
            setExportAnchor(null);
          }}
        >
          Print
        </MenuItem>
      </Menu>
    </Box>
  );
}
