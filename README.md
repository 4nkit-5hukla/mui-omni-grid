# mui-omni-grid

> A free, open-source, zero-dependency React & MUI Data Grid library providing **Community**, **Pro**, and **Premium** capabilities behind a familiar MUI X-compatible interface (`OmniGrid`, `DataGrid`, `DataGridPro`, `DataGridPremium`).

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

- **Core (Community)**: Sorting (single & multi-column), Filtering (multi-criteria AND/OR, quick filter, type-aware operators), Pagination, Row & Checkbox Selection, Inline Cell Editing (`text`, `number`, `boolean`, `singleSelect`, `date`, custom `renderEditCell`), Density (`compact`, `standard`, `comfortable`), Custom Slots & `slotProps`, `apiRef` imperative handle.
- **Pro**: Row & Column Virtualization, Column Pinning (left/right), Row Pinning (top/bottom), Column Resizing, Column Reordering (drag & drop), Column Grouping Headers, Header Filters, Tree Data (`treeData`, `getTreeDataPath`), Master-Detail Panels (`getDetailPanelContent`), Server-side `dataSource` lazy loading.
- **Premium**: Row Grouping (`rowGroupingModel`), Aggregation (`sum`, `avg`, `min`, `max`, `size`, custom), Cell Range Selection (click, Shift+click, drag), Clipboard Copy (`Ctrl/Cmd+C`), Context Menu, Native CSV, OOXML Excel (`.xlsx`), and Print Export.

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
