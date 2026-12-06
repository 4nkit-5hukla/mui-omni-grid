import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider, createTheme } from "@mui/material";
import {
  DataGrid,
  DataGridPremium,
  DataGridPro,
  OmniGrid,
} from "../components/OmniGrid";
import { getOmniGridUtilityClass, omniGridClasses } from "../engine/classes";
import type { GridApi, GridColDef } from "../engine/types";

interface RowData {
  id: number;
  name: string;
  role: string;
  age: number;
}

const COLUMNS: GridColDef<RowData>[] = [
  { field: "id", headerName: "ID", width: 70, type: "number" },
  { field: "name", headerName: "Name", width: 150, editable: true },
  { field: "role", headerName: "Role", width: 150 },
  { field: "age", headerName: "Age", width: 100, type: "number" },
];

const ROWS: RowData[] = [
  { id: 1, name: "Zoe", role: "Designer", age: 29 },
  { id: 2, name: "Alice", role: "Engineer", age: 34 },
  { id: 3, name: "Bob", role: "Manager", age: 41 },
];

describe("OmniGrid Component", () => {
  it("exports DataGrid, DataGridPro, and DataGridPremium aliases", () => {
    expect(DataGrid).toBe(OmniGrid);
    expect(DataGridPro).toBe(OmniGrid);
    expect(DataGridPremium).toBe(OmniGrid);
  });

  it("renders rows and columns and sorts on header click", () => {
    render(<OmniGrid rows={ROWS} columns={COLUMNS} disableVirtualization />);
    expect(screen.getByText("Zoe")).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Name"));
    const cells = screen.getAllByRole("gridcell");
    const firstRowNameCell = cells.find((c) => c.textContent === "Alice");
    expect(firstRowNameCell).toBeDefined();
  });

  it("supports checkbox selection and reports model changes", () => {
    const onSelection = vi.fn();
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        disableVirtualization
        onRowSelectionModelChange={onSelection}
      />
    );

    const checkbox = screen.getByLabelText("Select row 1");
    fireEvent.click(checkbox);
    expect(onSelection).toHaveBeenCalledWith([1]);
  });

  it("supports inline cell editing and processRowUpdate", () => {
    const processRowUpdate = vi.fn((newRow) => newRow);
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        disableVirtualization
        processRowUpdate={processRowUpdate}
      />
    );

    const cell = screen.getByText("Zoe");
    fireEvent.doubleClick(cell);
    const input = screen.getByDisplayValue("Zoe");
    fireEvent.change(input, { target: { value: "Zara" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(processRowUpdate.mock.calls[0][0].name).toBe("Zara");
  });

  it("supports master-detail panel expansion", () => {
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        disableVirtualization
        getDetailPanelContent={({ row }) => (
          <div>Detail for {row.name}</div>
        )}
      />
    );

    const toggles = screen.getAllByLabelText("Toggle detail panel");
    fireEvent.click(toggles[0]);
    expect(screen.getByText("Detail for Zoe")).toBeInTheDocument();
  });

  it("exposes imperative GridApi via apiRef", () => {
    const apiRef: React.MutableRefObject<GridApi | null> = { current: null };
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        apiRef={apiRef}
        disableVirtualization
      />
    );

    expect(apiRef.current).not.toBeNull();
    expect(apiRef.current!.getAllRowIds()).toEqual([1, 2, 3]);
    const csv = apiRef.current!.getDataAsCsv({ utf8WithBom: false });
    expect(csv).toContain("Zoe,Designer,29");
  });

  it("applies OM-NI utility classes, custom classes overrides, and renders in dark theme", () => {
    const darkTheme = createTheme({ palette: { mode: "dark" } });
    const { container } = render(
      <ThemeProvider theme={darkTheme}>
        <OmniGrid
          rows={ROWS}
          columns={COLUMNS}
          showToolbar
          disableVirtualization
          classes={{
            root: "custom-grid-root",
            row: "custom-grid-row",
            cell: "custom-grid-cell",
            toolbarContainer: "custom-grid-toolbar",
          }}
        />
      </ThemeProvider>
    );

    expect(getOmniGridUtilityClass("root")).toBe("OM-NI-root");
    expect(omniGridClasses.row).toBe("OM-NI-row");
    expect(container.querySelector(".OM-NI-root.custom-grid-root")).not.toBeNull();
    expect(container.querySelector(".OM-NI-toolbarContainer.custom-grid-toolbar")).not.toBeNull();
    expect(container.querySelectorAll(".OM-NI-row.custom-grid-row")).toHaveLength(3);
    expect(container.querySelector(".OM-NI-cell.custom-grid-cell")).not.toBeNull();
  });
});
