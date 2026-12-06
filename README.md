# mui-omni-grid

[![npm version](https://img.shields.io/npm/v/mui-omni-grid.svg)](https://www.npmjs.com/package/mui-omni-grid)
[![CI](https://github.com/4nkit-5hukla/mui-omni-grid/actions/workflows/ci.yml/badge.svg)](https://github.com/4nkit-5hukla/mui-omni-grid/actions/workflows/ci.yml)
[![Publish to npm](https://github.com/4nkit-5hukla/mui-omni-grid/actions/workflows/publish-npm.yml/badge.svg)](https://github.com/4nkit-5hukla/mui-omni-grid/actions/workflows/publish-npm.yml)
[![Storybook](https://img.shields.io/badge/Storybook-Live_Docs-ff4785.svg)](https://4nkit-5hukla.github.io/mui-omni-grid/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18%20%7C%2019-61dafb.svg)](https://react.dev/)
[![MUI](https://img.shields.io/badge/MUI-v5%20%7C%20v6%20%7C%20v7%20%7C%20v9-007fff.svg)](https://mui.com/)

📖 <a href="https://4nkit-5hukla.github.io/mui-omni-grid/" target="_blank" rel="noopener noreferrer">**View Live Interactive Storybook Documentation**</a>

---

## Features

- **Sorting & Filtering**: Single & multi-column sorting, multi-criteria AND/OR filtering, quick filter, header filters, and type-aware operators.
- **Pagination & Virtualization**: Client/server pagination, row virtualization, and `dataSource` lazy loading.
- **Selection & Editing**: Row & checkbox selection, cell range selection (click, Shift+click, drag), and inline cell editing (`text`, `number`, `boolean`, `singleSelect`, `date`, custom `renderEditCell`).
- **Columns & Pinning**: Column pinning (left/right), row pinning (top/bottom), column resizing, drag & drop column reordering, column grouping headers, and visibility controls.
- **Hierarchy & Details**: Tree data (`treeData`, `getTreeDataPath`), row grouping (`rowGroupingModel`), aggregations (`sum`, `avg`, `min`, `max`, `size`, custom), and Master-Detail panels (`getDetailPanelContent`).
- **Export, Clipboard & Customization**: Native CSV, OOXML Excel (`.xlsx`), and Print export, `Ctrl/Cmd+C` clipboard copy, context menu, density modes (`compact`, `standard`, `comfortable`), custom `slots` & `slotProps`, and `apiRef` imperative handle.

## Installation

```bash
npm install mui-omni-grid
```

Ensure peer dependencies are installed:

```bash
npm install @mui/material @mui/icons-material @emotion/react @emotion/styled react react-dom
```

## Quick Start

```tsx
import { OmniGrid, type GridColDef } from "mui-omni-grid";

const columns: GridColDef[] = [
  { field: "id", headerName: "ID", width: 70, type: "number" },
  { field: "name", headerName: "Name", width: 160, editable: true },
  { field: "salary", headerName: "Salary", width: 130, type: "number" },
];

const rows = [
  { id: 1, name: "Alice", salary: 120000 },
  { id: 2, name: "Bob", salary: 95000 },
];

export default function App() {
  return (
    <OmniGrid
      rows={rows}
      columns={columns}
      pagination
      checkboxSelection
      showToolbar
      cellSelection
      aggregationModel={{ salary: "sum" }}
    />
  );
}
```

## Styling with `classes` & `OM-NI-*` Utility Classes

Every slot in `OmniGrid` emits an `OM-NI-*` utility class (alongside `MuiDataGrid-*` compatibility classes) and accepts overrides via the `classes` prop (`Partial<GridClasses>`):

```tsx
import {
  OmniGrid,
  GridCell,
  GRID_CHECKBOX_SELECTION_COL_DEF,
  omniGridClasses,
  getOmniGridUtilityClass,
  type GridClasses,
} from "mui-omni-grid";

<OmniGrid
  rows={rows}
  columns={[{ ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 }, ...columns]}
  pinnedColumns={{ left: ["__check__", "name"] }}
  slots={{
    cell: (props) => <GridCell {...props} />,
  }}
  classes={{
    root: "my-custom-grid",
    row: "my-custom-row",
    cell: "my-custom-cell",
    cellCheckbox: "my-checkbox-cell",
    menuIcon: "my-menu-icon",
  }}
/>;
```

Supports Light & Dark themes automatically, v9 `GridRowSelectionModel` (`{ type: "include" | "exclude", ids: Set<GridRowId> }`) and legacy `GridRowId[]`, `GridColDef.display` (`"flex" | "block"`), `Shift + Wheel` horizontal scrolling, top `LinearProgress` loading overlay, keyboard arrow + `Space` selection, and inherits `theme.components.MuiOmniGrid.defaultProps` from MUI `ThemeProvider`.
