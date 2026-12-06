import type { GridColDef } from "./types";

export const GRID_CHECKBOX_SELECTION_FIELD = "__check__";

export const GRID_CHECKBOX_SELECTION_COL_DEF: GridColDef<any> = {
  field: GRID_CHECKBOX_SELECTION_FIELD,
  type: "custom",
  headerName: "Checkbox selection",
  width: 50,
  resizable: false,
  sortable: false,
  filterable: false,
  hideable: false,
  pinnable: true,
  disableColumnMenu: true,
  disableReorder: true,
  disableExport: true,
  align: "center",
  headerAlign: "center",
};
