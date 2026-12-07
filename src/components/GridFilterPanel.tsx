import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import { getFilterOperatorsForColumn } from "../engine/operators";
import type {
  GridColDef,
  GridFilterItem,
  GridFilterModel,
  GridLogicOperator,
  GridValidRowModel,
} from "../engine/types";

export interface GridFilterPanelProps<
  R extends GridValidRowModel = GridValidRowModel,
> {
  columns: readonly GridColDef<R>[];
  filterModel: GridFilterModel;
  onFilterModelChange: (model: GridFilterModel) => void;
}

export function GridFilterPanel<
  R extends GridValidRowModel = GridValidRowModel,
>({
  columns,
  filterModel,
  onFilterModelChange,
}: GridFilterPanelProps<R>) {
  const filterableCols = columns.filter(
    (c) => c.filterable !== false && !c.field.startsWith("__") && c.type !== "actions"
  );

  const items = filterModel.items ?? [];

  const handleAdd = () => {
    const firstCol = filterableCols[0];
    if (!firstCol) return;
    const ops = getFilterOperatorsForColumn(firstCol);
    const nextItem: GridFilterItem = {
      id: Date.now() + Math.random(),
      field: firstCol.field,
      operator: ops[0]?.value ?? "contains",
      value: "",
    };
    onFilterModelChange({
      ...filterModel,
      items: [...items, nextItem],
    });
  };

  const handleUpdate = (idx: number, patch: Partial<GridFilterItem>) => {
    const next = items.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, ...patch };
      if (patch.field) {
        const col = filterableCols.find((c) => c.field === patch.field);
        if (col) {
          const ops = getFilterOperatorsForColumn(col);
          updated.operator = ops[0]?.value ?? "contains";
          updated.value = "";
        }
      }
      return updated;
    });
    onFilterModelChange({ ...filterModel, items: next });
  };

  const handleRemove = (idx: number) => {
    onFilterModelChange({
      ...filterModel,
      items: items.filter((_, i) => i !== idx),
    });
  };

  return (
    <Box sx={{ p: 2, minWidth: 420, maxWidth: 560 }}>
      <Stack
        direction="row"
        sx={{ mb: 1.5, alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          Filters
        </Typography>
        {items.length > 1 && (
          <FormControl size="small" sx={{ minWidth: 90 }}>
            <Select
              value={filterModel.logicOperator ?? "and"}
              onChange={(e) =>
                onFilterModelChange({
                  ...filterModel,
                  logicOperator: e.target.value as GridLogicOperator,
                })
              }
            >
              <MenuItem value="and">AND</MenuItem>
              <MenuItem value="or">OR</MenuItem>
            </Select>
          </FormControl>
        )}
      </Stack>

      <Stack spacing={1.25}>
        {items.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No active filters. Click &ldquo;Add filter&rdquo; to filter rows.
          </Typography>
        )}
        {items.map((item, idx) => {
          const col =
            filterableCols.find((c) => c.field === item.field) ??
            filterableCols[0];
          const ops = col ? getFilterOperatorsForColumn(col) : [];
          const currentOp = ops.find((o) => o.value === item.operator) ?? ops[0];
          const needsValue = currentOp?.requiresFilterValue !== false;

          return (
            <Stack
              key={item.id ?? idx}
              direction="row"
              spacing={1}
              sx={{ alignItems: "center" }}
            >
              <IconButton
                size="small"
                color="default"
                aria-label="Remove filter"
                onClick={() => handleRemove(idx)}
              >
                <DeleteOutlinedIcon fontSize="small" />
              </IconButton>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Column</InputLabel>
                <Select
                  label="Column"
                  value={item.field}
                  onChange={(e) =>
                    handleUpdate(idx, { field: e.target.value })
                  }
                >
                  {filterableCols.map((c) => (
                    <MenuItem key={c.field} value={c.field}>
                      {c.headerName ?? c.field}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 115 }}>
                <InputLabel>Operator</InputLabel>
                <Select
                  label="Operator"
                  value={item.operator}
                  onChange={(e) =>
                    handleUpdate(idx, { operator: e.target.value })
                  }
                >
                  {ops.map((op) => (
                    <MenuItem key={op.value} value={op.value}>
                      {op.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {needsValue && (
                <TextField
                  size="small"
                  label="Value"
                  value={item.value ?? ""}
                  onChange={(e) =>
                    handleUpdate(idx, { value: e.target.value })
                  }
                  sx={{ flex: 1 }}
                />
              )}
            </Stack>
          );
        })}
      </Stack>

      <Stack
        direction="row"
        sx={{ mt: 2, justifyContent: "space-between" }}
      >
        <Button
          size="small"
          variant="text"
          color="primary"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={filterableCols.length === 0}
        >
          Add filter
        </Button>
        {items.length > 0 && (
          <Button
            size="small"
            variant="text"
            color="inherit"
            onClick={() => onFilterModelChange({ ...filterModel, items: [] })}
          >
            Clear all
          </Button>
        )}
      </Stack>
    </Box>
  );
}
