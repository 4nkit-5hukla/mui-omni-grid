import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import PushPinIcon from "@mui/icons-material/PushPin";
import type {
  GridColDef,
  GridColumnVisibilityModel,
  GridPinnedColumnFields,
  GridPinnedPosition,
  GridValidRowModel,
} from "../engine/types";

export interface GridColumnsPanelProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  columns: readonly GridColDef<R>[];
  columnVisibilityModel: GridColumnVisibilityModel;
  onColumnVisibilityModelChange: (model: GridColumnVisibilityModel) => void;
  pinnedColumns: GridPinnedColumnFields;
  onPinColumn: (field: string, side: GridPinnedPosition | null) => void;
  disableColumnPinning?: boolean;
}

export function GridColumnsPanel<
  R extends GridValidRowModel = GridValidRowModel,
>({
  columns,
  columnVisibilityModel,
  onColumnVisibilityModelChange,
  pinnedColumns,
  onPinColumn,
  disableColumnPinning = false,
}: GridColumnsPanelProps<R>) {
  const [search, setSearch] = useState("");
  const manageableCols = columns.filter((c) => !c.field.startsWith("__"));
  const filtered = manageableCols.filter((c) =>
    (c.headerName ?? c.field).toLowerCase().includes(search.toLowerCase())
  );

  const leftSet = new Set(pinnedColumns.left ?? []);
  const rightSet = new Set(pinnedColumns.right ?? []);

  const toggleCol = (field: string, visible: boolean) => {
    onColumnVisibilityModelChange({
      ...columnVisibilityModel,
      [field]: visible,
    });
  };

  const setAll = (visible: boolean) => {
    const next: GridColumnVisibilityModel = { ...columnVisibilityModel };
    for (const c of manageableCols) {
      if (c.hideable !== false) next[c.field] = visible;
    }
    onColumnVisibilityModelChange(next);
  };

  return (
    <Box sx={{ p: 2, width: 280 }}>
      <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
        Columns
      </Typography>
      <TextField
        size="small"
        fullWidth
        placeholder="Find column..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 1.5 }}
      />
      <Stack spacing={0.25} sx={{ maxHeight: 260, overflowY: "auto" }}>
        {filtered.map((col) => {
          const isVisible = columnVisibilityModel[col.field] !== false;
          const isLeft = leftSet.has(col.field);
          const isRight = rightSet.has(col.field);

          return (
            <Stack
              key={col.field}
              direction="row"
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={isVisible}
                    disabled={col.hideable === false}
                    onChange={(e) => toggleCol(col.field, e.target.checked)}
                  />
                }
                label={
                  <Typography variant="body2" noWrap>
                    {col.headerName ?? col.field}
                  </Typography>
                }
                sx={{ mr: 0, flex: 1, minWidth: 0 }}
              />
              {!disableColumnPinning && col.pinnable !== false && (
                <Stack direction="row" spacing={0.25}>
                  <Tooltip title={isLeft ? "Unpin left" : "Pin left"}>
                    <IconButton
                      size="small"
                      color={isLeft ? "primary" : "default"}
                      onClick={() =>
                        onPinColumn(col.field, isLeft ? null : "left")
                      }
                    >
                      <PushPinIcon
                        sx={{ fontSize: 15, transform: "rotate(-45deg)" }}
                      />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isRight ? "Unpin right" : "Pin right"}>
                    <IconButton
                      size="small"
                      color={isRight ? "primary" : "default"}
                      onClick={() =>
                        onPinColumn(col.field, isRight ? null : "right")
                      }
                    >
                      <PushPinIcon
                        sx={{ fontSize: 15, transform: "rotate(45deg)" }}
                      />
                    </IconButton>
                  </Tooltip>
                </Stack>
              )}
            </Stack>
          );
        })}
      </Stack>
      <Stack
        direction="row"
        sx={{ mt: 1.5, justifyContent: "space-between" }}
      >
        <Button
          size="small"
          variant="text"
          color="primary"
          onClick={() => setAll(false)}
        >
          Hide all
        </Button>
        <Button
          size="small"
          variant="text"
          color="primary"
          onClick={() => setAll(true)}
        >
          Show all
        </Button>
      </Stack>
    </Box>
  );
}
