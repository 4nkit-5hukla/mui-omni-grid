import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider, createTheme } from "@mui/material";
import {
  DataGrid,
  DataGridPremium,
  DataGridPro,
  GRID_CHECKBOX_SELECTION_COL_DEF,
  GRID_CHECKBOX_SELECTION_FIELD,
  GridCell,
  GridColumnMenu,
  OmniGrid,
  getOmniGridUtilityClass,
  omniGridClasses,
  type GridApi,
  type GridCellProps,
  type GridClasses,
  type GridColDef,
  type GridRowSelectionModel,
} from "../index";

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

  it("supports checkbox selection and emits v9 GridRowSelectionModel by default", () => {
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
    expect(onSelection).toHaveBeenCalledTimes(1);
    const emitted: GridRowSelectionModel = onSelection.mock.calls[0][0];
    expect(emitted.type).toBe("include");
    expect(Array.from(emitted.ids)).toEqual([1]);
  });

  it("supports legacy array rowSelectionModel backwards compatibility", () => {
    const onSelection = vi.fn();
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        disableVirtualization
        rowSelectionModel={[2]}
        onRowSelectionModelChange={onSelection}
      />
    );

    fireEvent.click(screen.getByLabelText("Select row 1"));
    expect(onSelection).toHaveBeenCalledWith([2, 1]);
  });

  it("selects only current page rows with Select All in paginationMode='server'", () => {
    const onSelection = vi.fn();
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        paginationMode="server"
        rowCount={50}
        initialState={{ pagination: { paginationModel: { pageSize: 20 } } }}
        pageSizeOptions={[20]}
        rowSelectionModel={{ type: "include", ids: new Set() }}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    fireEvent.click(screen.getByLabelText("Select all rows"));
    const model: GridRowSelectionModel = onSelection.mock.calls[0][0];
    expect(model.type).toBe("include");
    expect(Array.from(model.ids)).toEqual([1, 2, 3]);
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

  it("supports custom cell slot with GridCell / GridCellProps and display='flex'|'block'", () => {
    const flexCols: GridColDef<RowData>[] = [
      { field: "name", headerName: "Name", width: 140, display: "flex" },
      { field: "role", headerName: "Role", width: 140, display: "block" },
    ];

    render(
      <OmniGrid
        rows={ROWS}
        columns={flexCols}
        disableVirtualization
        slots={{
          cell: (props: GridCellProps) =>
            props.column.field === "name" ? (
              <GridCell {...props}>
                <span data-testid={`custom-${props.rowId}`}>
                  Custom:{props.row.name}
                </span>
              </GridCell>
            ) : (
              <GridCell {...props} />
            ),
        }}
      />
    );

    expect(screen.getByTestId("custom-1")).toHaveTextContent("Custom:Zoe");
    const flexCell = screen.getByTestId("custom-1").closest("[role='gridcell']")!;
    const blockCell = screen.getByText("Designer").closest("[role='gridcell']")!;
    expect(getComputedStyle(flexCell).display).toBe("flex");
    expect(getComputedStyle(blockCell).display).toBe("block");
  });

  it("uses GRID_CHECKBOX_SELECTION_COL_DEF in columns without duplicating checkbox column and supports pinning", () => {
    const cols: GridColDef<RowData>[] = [
      { ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 },
      { field: "name", headerName: "Name", width: 180 },
      { field: "role", headerName: "Role", width: 200 },
    ];

    const { container } = render(
      <OmniGrid
        rows={ROWS}
        columns={cols}
        checkboxSelection
        pinnedColumns={{ left: [GRID_CHECKBOX_SELECTION_FIELD, "name"] }}
        disableVirtualization
      />
    );

    // Only one checkbox column per row + 1 header select-all = 4 checkboxes total
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(4);
    const headerCheck = container
      .querySelector('.OM-NI-columnHeader.MuiDataGrid-cellCheckbox') as HTMLElement;
    expect(headerCheck).not.toBeNull();
    expect(getComputedStyle(headerCheck).width).toBe("52px");
    const pinnedNameHeader = container
      .querySelector('.OM-NI-columnHeaderPinnedLeft[aria-colindex="2"]') as HTMLElement;
    expect(pinnedNameHeader).not.toBeNull();
    expect(getComputedStyle(pinnedNameHeader).left).toBe("52px");
  });

  it("emits GridClasses + MuiDataGrid-* classes, LinearProgress loading overlay, and ARIA/keyboard navigation", () => {
    const customClasses: Partial<GridClasses> = {
      root: "app-root",
      cell: "app-cell",
      columnHeaders: "app-headers",
      footerContainer: "app-footer",
      menuIcon: "app-menu-icon",
      cellCheckbox: "app-cell-checkbox",
      columnHeaderTitle: "app-header-title",
      columnSeparator: "app-col-sep",
    };
    const onSelection = vi.fn();

    const { container } = render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        loading
        rowHeight={46}
        columnHeaderHeight={42}
        classes={customClasses}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    const grid = screen.getByRole("grid");
    expect(grid).toHaveAttribute("aria-multiselectable", "true");
    // Top LinearProgress default loading indicator
    expect(screen.getByRole("progressbar")).toBeInTheDocument();

    // MUI-compatible global class hooks
    expect(container.querySelector(".MuiDataGrid-root.app-root")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-virtualScroller")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-columnHeaders.app-headers")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-columnHeader")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-columnHeaderTitle.app-header-title")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-columnSeparator.app-col-sep")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-menuIcon.app-menu-icon")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-cell.app-cell")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-cellCheckbox.app-cell-checkbox")).not.toBeNull();
    expect(container.querySelector(".MuiDataGrid-footerContainer.app-footer")).not.toBeNull();

    // ARIA rowindex / colindex / selected & keyboard navigation + Space selection
    const firstDataRow = container.querySelector('[role="row"][aria-rowindex="2"]');
    expect(firstDataRow).toHaveAttribute("aria-selected", "false");
    const nameCell = screen.getByText("Zoe").closest('[role="gridcell"]') as HTMLElement;
    expect(nameCell).toHaveAttribute("aria-colindex", "3");

    fireEvent.mouseDown(nameCell);
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: " " });

    expect(onSelection).toHaveBeenCalledTimes(1);
    const emitted: GridRowSelectionModel = onSelection.mock.calls[0][0];
    expect(Array.from(emitted.ids)).toEqual([2]);
  });

  it("scrolls horizontally on Shift + mouse wheel when sideways scroll room exists", () => {
    const apiRef: React.MutableRefObject<GridApi | null> = { current: null };
    const { container } = render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        apiRef={apiRef}
        disableVirtualization
      />
    );

    const scroller = container.querySelector(".MuiDataGrid-virtualScroller") as HTMLDivElement;
    expect(apiRef.current?.rootElementRef?.current).not.toBeNull();

    Object.defineProperty(scroller, "scrollWidth", { value: 900, configurable: true });
    Object.defineProperty(scroller, "clientWidth", { value: 400, configurable: true });
    scroller.scrollLeft = 0;

    // Can scroll right when shiftKey + deltaY > 0
    const evRight = new WheelEvent("wheel", {
      deltaY: 120,
      deltaX: 0,
      shiftKey: true,
      cancelable: true,
    });
    scroller.dispatchEvent(evRight);
    expect(evRight.defaultPrevented).toBe(true);
    expect(scroller.scrollLeft).toBe(120);

    // Trackpad two-finger horizontal swipe (deltaX !== 0) is left to native scrolling
    const evTrackpad = new WheelEvent("wheel", {
      deltaY: 10,
      deltaX: 40,
      shiftKey: true,
      cancelable: true,
    });
    scroller.dispatchEvent(evTrackpad);
    expect(evTrackpad.defaultPrevented).toBe(false);

    // When already at left boundary (scrollLeft === 0) scrolling left should NOT preventDefault
    scroller.scrollLeft = 0;
    const evLeftBoundary = new WheelEvent("wheel", {
      deltaY: -60,
      deltaX: 0,
      shiftKey: true,
      cancelable: true,
    });
    scroller.dispatchEvent(evLeftBoundary);
    expect(evLeftBoundary.defaultPrevented).toBe(false);
  });

  it("fills parent height by default, keeps root out of tab order, sets row aria-selected, uses opaque pinned backgrounds, and emits no MUI 9 prop warnings", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cols: GridColDef<RowData>[] = [
      { ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 },
      { field: "name", headerName: "Name", width: 150 },
      { field: "role", headerName: "Role", width: 150 },
    ];

    const darkTheme = createTheme({ palette: { mode: "dark" } });
    const { container } = render(
      <ThemeProvider theme={darkTheme}>
        <OmniGrid
          rows={ROWS}
          columns={cols}
          checkboxSelection
          showToolbar
          pagination
          pinnedColumns={{ left: [GRID_CHECKBOX_SELECTION_FIELD, "name"] }}
          rowSelectionModel={{ type: "include", ids: new Set([1]) }}
          disableVirtualization
        />
      </ThemeProvider>
    );

    const grid = screen.getByRole("grid");
    // Root is not a tab stop; initial body cell has tabIndex 0
    expect(grid.getAttribute("tabindex")).toBeNull();
    expect(getComputedStyle(grid).height).toBe("100%");

    // Both header and body checkbox labels exist and map to <input type="checkbox">
    expect(screen.getByLabelText("Select all rows")).toHaveAttribute("type", "checkbox");
    expect(screen.getByLabelText("Select row 1")).toHaveAttribute("type", "checkbox");

    // role="row" is the .MuiDataGrid-row element and carries accurate aria-selected
    const selectedRow = container.querySelector('.MuiDataGrid-row[role="row"][data-id="1"]') as HTMLElement;
    const unselectedRow = container.querySelector('.MuiDataGrid-row[role="row"][data-id="2"]') as HTMLElement;
    expect(selectedRow).toHaveAttribute("aria-selected", "true");
    expect(unselectedRow).toHaveAttribute("aria-selected", "false");

    // Pinned selected cell & pinned header cell use non-inherit opaque backgrounds
    const pinnedSelectedCell = selectedRow.querySelector('.OM-NI-cellPinnedLeft[data-field="name"]') as HTMLElement;
    const pinnedHeader = container.querySelector('.OM-NI-columnHeaderPinnedLeft[aria-colindex="2"]') as HTMLElement;
    expect(getComputedStyle(pinnedSelectedCell).backgroundImage).toContain("linear-gradient");
    expect(getComputedStyle(pinnedSelectedCell).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(pinnedHeader).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");

    // Column header titles must NOT render <h6> / heading elements
    expect(container.querySelectorAll("h1, h2, h3, h4, h5, h6, [role='heading']")).toHaveLength(0);

    // Ensure no React DOM prop warnings fired
    const domPropWarnings = errorSpy.mock.calls.filter((args) =>
      String(args[0]).includes("does not recognize the")
    );
    expect(domPropWarnings).toHaveLength(0);
    errorSpy.mockRestore();
  });

  it("shows MUI DataGridPro column menu items, respects disable flags, opens panels, and calls onPinnedColumnsChange with full model", () => {
    const onPinnedChange = vi.fn();
    const cols: GridColDef<RowData>[] = [
      { ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 },
      { field: "name", headerName: "Name", width: 150, sortable: false },
      { field: "role", headerName: "Role", width: 150, sortable: false },
      {
        field: "age",
        headerName: "Age",
        width: 100,
        type: "number",
        sortable: false,
        filterable: false,
        hideable: false,
      },
    ];

    render(
      <OmniGrid
        rows={ROWS}
        columns={cols}
        checkboxSelection
        pinnedColumns={{ left: [GRID_CHECKBOX_SELECTION_FIELD, "name"], right: [] }}
        onPinnedColumnsChange={onPinnedChange}
        disableVirtualization
      />
    );

    // 1. Open menu on already left-pinned "Name" column
    fireEvent.click(screen.getByLabelText("Name menu"));
    expect(screen.queryByText("Pin to left")).toBeNull();
    expect(screen.getByText("Pin to right")).toBeInTheDocument();
    expect(screen.getByText("Unpin")).toBeInTheDocument();
    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("Hide column")).toBeInTheDocument();
    expect(screen.getByText("Manage columns")).toBeInTheDocument();
    // Plain grid with no rowGrouping / aggregation must NOT show Group by or Aggregation items
    expect(screen.queryByText(/Group by/i)).toBeNull();
    expect(screen.queryByText(/Aggregation/i)).toBeNull();

    // 2. Open menu on unpinned "Role" column and Pin to left (controlled)
    fireEvent.click(screen.getByLabelText("Role menu"));
    expect(screen.getByText("Pin to left")).toBeInTheDocument();
    expect(screen.getByText("Pin to right")).toBeInTheDocument();
    expect(screen.queryByText("Unpin")).toBeNull();

    fireEvent.click(screen.getByText("Pin to left"));
    expect(onPinnedChange).toHaveBeenCalledWith({
      left: [GRID_CHECKBOX_SELECTION_FIELD, "name", "role"],
      right: [],
    });

    // 3. Open Filter panel from column menu even without toolbar
    fireEvent.click(screen.getByLabelText("Role menu"));
    fireEvent.click(screen.getByText("Filter"));
    expect(screen.getByText("Filters")).toBeInTheDocument();
    expect(screen.getByText("Add filter")).toBeInTheDocument();

    // Close filter popover via backdrop click or re-open menu on "Age" (filterable: false, hideable: false)
    fireEvent.click(screen.getByLabelText("Age menu"));
    expect(screen.queryByText("Filter")).toBeNull();
    expect(screen.queryByText("Hide column")).toBeNull();
    expect(screen.getByText("Manage columns")).toBeInTheDocument();

    // 4. Open Manage columns panel from column menu
    fireEvent.click(screen.getByText("Manage columns"));
    expect(screen.getByPlaceholderText("Find column...")).toBeInTheDocument();
  });

  it("supports Group by / Aggregation when active, disableRowGrouping, GridColumnMenu slots, and localeText", () => {
    const { rerender } = render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        rowGroupingModel={[]}
        aggregationModel={{}}
        localeText={{
          pinToLeft: "Fixer à gauche",
          columnMenuFilter: "Filtrer",
          columnMenuHideColumn: "Masquer",
          columnMenuManageColumns: "Gérer colonnes",
          groupColumn: (name) => `Grouper par ${name}`,
        }}
        disableVirtualization
      />
    );

    fireEvent.click(screen.getByLabelText("Age menu"));
    expect(screen.getByText("Fixer à gauche")).toBeInTheDocument();
    expect(screen.getByText("Filtrer")).toBeInTheDocument();
    expect(screen.getByText("Masquer")).toBeInTheDocument();
    expect(screen.getByText("Gérer colonnes")).toBeInTheDocument();
    expect(screen.getByText("Grouper par Age")).toBeInTheDocument();
    expect(screen.getByText("Aggregation: Sum")).toBeInTheDocument();

    // Passing disableRowGrouping and custom slots.columnMenu drops pinning & grouping items
    rerender(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        rowGroupingModel={[]}
        disableRowGrouping
        disableColumnSelector
        slots={{
          columnMenu: (menuProps) => (
            <GridColumnMenu
              {...menuProps}
              slots={{
                columnMenuPinningItem: null,
              }}
            />
          ),
        }}
        disableVirtualization
      />
    );

    fireEvent.click(screen.getByLabelText("Name menu"));
    expect(screen.queryByText("Pin to left")).toBeNull();
    expect(screen.queryByText(/Group by/i)).toBeNull();
    expect(screen.queryByText("Manage columns")).toBeNull();
    expect(screen.getByText("Filter")).toBeInTheDocument();
  });

  it("toggles row and preserves existing selection on plain click with checkboxSelection", () => {
    const events: string[] = [];
    const onSelection = vi.fn((_model: GridRowSelectionModel) => {
      events.push("selection");
    });
    const onRowClick = vi.fn(() => {
      events.push("rowClick");
    });

    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        onRowClick={onRowClick}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    fireEvent.click(screen.getByText("Zoe"));
    expect(events).toEqual(["rowClick", "selection"]);
    expect(Array.from(onSelection.mock.calls[0][0].ids)).toEqual([1]);

    fireEvent.click(screen.getByText("Alice"));
    expect(Array.from(onSelection.mock.calls[1][0].ids)).toEqual([1, 2]);

    // Clicking row 1 again toggles it off while keeping row 2
    fireEvent.click(screen.getByText("Zoe"));
    expect(Array.from(onSelection.mock.calls[2][0].ids)).toEqual([2]);
  });

  it("handles plain click, Ctrl/Meta click, and Shift range click without checkboxSelection", () => {
    const fourRows: RowData[] = [
      ...ROWS,
      { id: 4, name: "Diana", role: "Lead", age: 38 },
    ];
    const onSelection = vi.fn();

    render(
      <OmniGrid
        rows={fourRows}
        columns={COLUMNS}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    // Plain click selects only row 1
    fireEvent.click(screen.getByText("Zoe"));
    expect(Array.from(onSelection.mock.calls[0][0].ids)).toEqual([1]);

    // Ctrl+click toggles row 3 and keeps row 1
    fireEvent.click(screen.getByText("Bob"), { ctrlKey: true });
    expect(Array.from(onSelection.mock.calls[1][0].ids)).toEqual([1, 3]);

    // Meta+click toggles row 1 off while keeping row 3
    fireEvent.click(screen.getByText("Zoe"), { metaKey: true });
    expect(Array.from(onSelection.mock.calls[2][0].ids)).toEqual([3]);

    // Plain click on row 2 selects only row 2
    fireEvent.click(screen.getByText("Alice"));
    expect(Array.from(onSelection.mock.calls[3][0].ids)).toEqual([2]);

    // Clicking the sole selected row (row 2) deselects it
    fireEvent.click(screen.getByText("Alice"));
    expect(Array.from(onSelection.mock.calls[4][0].ids)).toEqual([]);

    // Plain click row 1 then Shift+click row 4 selects range [1, 2, 3, 4]
    fireEvent.click(screen.getByText("Zoe"));
    fireEvent.click(screen.getByText("Diana"), { shiftKey: true });
    expect(Array.from(onSelection.mock.calls[6][0].ids)).toEqual([1, 2, 3, 4]);

    // Plain clicking row 2 when multiple rows are selected reduces selection to just row 2
    fireEvent.click(screen.getByText("Alice"));
    expect(Array.from(onSelection.mock.calls[7][0].ids)).toEqual([2]);
  });

  it("respects isRowSelectable, disableMultipleRowSelection, and disableRowSelectionOnClick", () => {
    const onSelection = vi.fn();
    const { rerender } = render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        isRowSelectable={(params) => params.id !== 2}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    // Row 2 checkbox is disabled and clicking row 2 does not select it
    expect(screen.getByLabelText("Select row 2")).toBeDisabled();
    fireEvent.click(screen.getByText("Alice"));
    expect(onSelection).not.toHaveBeenCalled();

    // Shift+click from row 1 to row 3 skips non-selectable row 2
    fireEvent.click(screen.getByText("Zoe"));
    fireEvent.click(screen.getByText("Bob"), { shiftKey: true });
    expect(Array.from(onSelection.mock.calls[1][0].ids)).toEqual([1, 3]);

    // disableMultipleRowSelection never selects more than one row
    onSelection.mockClear();
    rerender(
      <OmniGrid
        key="single-select"
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        disableMultipleRowSelection
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );
    fireEvent.click(screen.getByText("Zoe"));
    fireEvent.click(screen.getByText("Bob"), { ctrlKey: true });
    fireEvent.click(screen.getByText("Alice"), { shiftKey: true });
    expect(Array.from(onSelection.mock.calls[0][0].ids)).toEqual([1]);
    expect(Array.from(onSelection.mock.calls[1][0].ids)).toEqual([3]);
    expect(Array.from(onSelection.mock.calls[2][0].ids)).toEqual([2]);

    // disableRowSelectionOnClick prevents row click selection
    onSelection.mockClear();
    rerender(
      <OmniGrid
        key="no-row-click"
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        disableRowSelectionOnClick
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );
    fireEvent.click(screen.getByText("Zoe"));
    expect(onSelection).not.toHaveBeenCalled();
  });

  it("does not select row when clicking interactive cell content or stopPropagation elements", () => {
    const onSelection = vi.fn();
    const interactiveCols: GridColDef<RowData>[] = [
      { field: "name", headerName: "Name", width: 120 },
      {
        field: "actions",
        headerName: "Actions",
        width: 360,
        renderCell: (params) => (
          <div>
            <button type="button">Edit {params.row.id}</button>
            <a href={`#row-${params.row.id}`}>Link {params.row.id}</a>
            <input aria-label={`Input ${params.row.id}`} defaultValue="x" />
            <span role="button" tabIndex={0}>
              Badge {params.row.id}
            </span>
            <span onClick={(e) => e.stopPropagation()}>Stopped {params.row.id}</span>
          </div>
        ),
      },
    ];

    render(
      <OmniGrid
        rows={ROWS}
        columns={interactiveCols}
        checkboxSelection
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit 1" }));
    fireEvent.click(screen.getByRole("link", { name: "Link 1" }));
    fireEvent.click(screen.getByLabelText("Input 1"));
    fireEvent.click(screen.getByRole("button", { name: "Badge 1" }));
    fireEvent.click(screen.getByText("Stopped 1"));
    fireEvent.keyDown(screen.getByRole("button", { name: "Edit 1" }), { key: " " });
    fireEvent.keyDown(screen.getByLabelText("Input 1"), { key: " " });
    expect(onSelection).not.toHaveBeenCalled();

    // Clicking non-interactive cell text in the same row still selects it
    fireEvent.click(screen.getByText("Zoe"));
    expect(onSelection).toHaveBeenCalledTimes(1);
    expect(Array.from(onSelection.mock.calls[0][0].ids)).toEqual([1]);
  });

  it("supports keyboard Space toggle and Shift+Space range extension", () => {
    const onSelection = vi.fn();
    render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        onRowSelectionModelChange={onSelection}
        disableVirtualization
      />
    );

    const grid = screen.getByRole("grid");
    const firstCell = screen.getByText("Zoe").closest('[role="gridcell"]') as HTMLElement;

    // Tabbing/focusing default cell and pressing Space selects row 1
    fireEvent.keyDown(firstCell, { key: " " });
    expect(Array.from(onSelection.mock.calls[0][0].ids)).toEqual([1]);

    // Focus cell via mouseDown on row 1, navigate down twice to row 3, Shift+Space extends range [1, 2, 3]
    fireEvent.mouseDown(firstCell);
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: " ", shiftKey: true });
    expect(Array.from(onSelection.mock.calls[1][0].ids)).toEqual([1, 2, 3]);
  });

  it("emits all 18 MuiDataGrid-<slot> class names including toolbar, overlays, checkboxes, and editInputCell", () => {
    const { container, rerender } = render(
      <OmniGrid
        rows={ROWS}
        columns={COLUMNS}
        checkboxSelection
        showToolbar
        rowSelectionModel={{ type: "include", ids: new Set([1]) }}
        disableVirtualization
      />
    );

    // Trigger inline edit on row 1 name cell to mount editInputCell
    fireEvent.doubleClick(screen.getByText("Zoe"));

    const presentSlots = [
      "root",
      "main",
      "toolbarContainer",
      "columnHeaders",
      "columnHeader",
      "columnHeaderCheckbox",
      "columnHeaderTitleContainer",
      "columnHeaderTitle",
      "columnSeparator",
      "menuIcon",
      "virtualScroller",
      "row",
      "cell",
      "cellCheckbox",
      "editInputCell",
      "footerContainer",
      "selectedRowCount",
    ];
    for (const slot of presentSlots) {
      expect(
        container.querySelector(`.MuiDataGrid-${slot}`),
        `Expected .MuiDataGrid-${slot} to be present`
      ).not.toBeNull();
    }

    // Empty / loading overlay emits .MuiDataGrid-overlay
    rerender(
      <OmniGrid
        rows={[]}
        columns={COLUMNS}
        loading
        disableVirtualization
      />
    );
    expect(container.querySelector(".MuiDataGrid-overlay")).not.toBeNull();
  });

  it("applies MuiDataGrid first then MuiOmniGrid defaultProps and styleOverrides (objects, callbacks, and partner overrides)", () => {
    const callbackSpy = vi.fn(({ theme, ownerState }: any) => ({
      backgroundColor: ownerState.checkboxSelection
        ? theme.palette.action.selected
        : "rgb(245, 245, 247)",
      textTransform: "uppercase",
      fontSize: "0.75rem",
    }));

    const theme = createTheme({
      components: {
        MuiDataGrid: {
          defaultProps: {
            rowHeight: 44,
            columnHeaderHeight: 40,
            showToolbar: true,
          },
          styleOverrides: {
            root: {
              border: 0,
              color: "rgb(10, 20, 30)",
            },
            columnHeaders: {
              backgroundColor: "rgb(245, 245, 247)",
            },
            columnHeader: ({ theme: t }: any) => ({
              "&:not(.MuiDataGrid-columnHeaderCheckbox)": {
                paddingLeft: t.spacing(4),
                paddingRight: t.spacing(4),
                "&:first-of-type": {
                  paddingLeft: t.spacing(5),
                },
              },
              "&:last-of-type": {
                paddingRight: t.spacing(5),
              },
            }),
            columnHeaderCheckbox: {
              maxWidth: "58px !important",
              minWidth: "58px !important",
            },
            columnHeaderTitleContainer: {
              padding: 0,
            },
            columnHeaderTitle: callbackSpy,
            toolbarContainer: {
              paddingLeft: "26px !important",
            },
            row: {
              "&:last-child": {
                "& .MuiDataGrid-cell": {
                  borderBottom: 0,
                },
              },
            },
            cell: ({ theme: t }: any) => ({
              borderColor: t.palette.divider,
              "&:not(.MuiDataGrid-cellCheckbox)": {
                paddingLeft: t.spacing(4),
                paddingRight: t.spacing(4),
              },
              "&:focus, &:focus-within": {
                outline: "none",
              },
            }),
            cellCheckbox: {
              maxWidth: "58px !important",
              minWidth: "58px !important",
            },
            editInputCell: {
              padding: 0,
            },
            footerContainer: {
              borderTop: "2px solid rgb(200, 200, 200)",
            },
            selectedRowCount: {
              margin: 0,
              paddingLeft: "32px",
            },
            main: {
              borderRadius: "4px",
            },
            virtualScroller: {
              backgroundColor: "rgb(252, 252, 252)",
            },
            overlay: {
              backgroundColor: "rgba(0, 0, 0, 0.05)",
            },
          },
        },
        MuiOmniGrid: {
          defaultProps: {
            // Overrides MuiDataGrid.defaultProps.rowHeight (44 -> 56), inherits showToolbar=true
            rowHeight: 56,
          },
          styleOverrides: {
            // Overrides MuiDataGrid.styleOverrides.root.color on top
            root: ({ theme: t }: any) => ({
              color: t.palette.primary.main,
            }),
            selectedRowCount: {
              paddingLeft: "40px",
            },
          },
        },
      },
    });

    const { container } = render(
      <ThemeProvider theme={theme}>
        <OmniGrid
          rows={ROWS}
          columns={COLUMNS}
          checkboxSelection
          columnHeaderHeight={48} // explicit prop overrides MuiDataGrid defaultProps (40)
          rowSelectionModel={{ type: "include", ids: new Set([1]) }}
          disableVirtualization
        />
      </ThemeProvider>
    );

    // defaultProps precedence: MuiOmniGrid (56) > MuiDataGrid (44); explicit columnHeaderHeight (48) > defaultProps (40); inherited showToolbar=true
    const toolbar = container.querySelector(".MuiDataGrid-toolbarContainer") as HTMLElement;
    expect(toolbar).not.toBeNull();
    expect(getComputedStyle(toolbar).paddingLeft).toBe("26px");

    const firstRow = container.querySelector('.MuiDataGrid-row[data-id="1"]') as HTMLElement;
    expect(getComputedStyle(firstRow).height).toBe("56px");

    const headerRow = container.querySelector('.MuiDataGrid-columnHeaders [role="row"]') as HTMLElement;
    expect(getComputedStyle(headerRow).height).toBe("48px");

    // styleOverrides callback received theme and ownerState
    expect(callbackSpy).toHaveBeenCalled();
    expect(callbackSpy.mock.calls[0][0].ownerState.checkboxSelection).toBe(true);

    // Precedence: MuiOmniGrid.styleOverrides.root overrides MuiDataGrid.styleOverrides.root.color, while border: 0 from MuiDataGrid remains
    const root = container.querySelector(".MuiDataGrid-root") as HTMLElement;
    expect(getComputedStyle(root).borderTopWidth).toBe("0px");
    expect(getComputedStyle(root).color).not.toBe("rgb(10, 20, 30)");

    // Partner portal rules: header bg, uppercase 0.75rem title, 58px checkbox columns, selectedRowCount precedence, no bottom border on last row cells
    const columnHeaders = container.querySelector(".MuiDataGrid-columnHeaders") as HTMLElement;
    expect(getComputedStyle(columnHeaders).backgroundColor).toBe("rgb(245, 245, 247)");

    const headerTitle = container.querySelector(".MuiDataGrid-columnHeaderTitle") as HTMLElement;
    expect(getComputedStyle(headerTitle).textTransform).toBe("uppercase");
    expect(getComputedStyle(headerTitle).fontSize).toBe("0.75rem");

    const headerCheck = container.querySelector(".MuiDataGrid-columnHeaderCheckbox") as HTMLElement;
    const cellCheck = container.querySelector(".MuiDataGrid-cellCheckbox:not(.MuiDataGrid-columnHeaderCheckbox)") as HTMLElement;
    expect(getComputedStyle(headerCheck).minWidth).toBe("58px");
    expect(getComputedStyle(headerCheck).maxWidth).toBe("58px");
    expect(getComputedStyle(cellCheck).minWidth).toBe("58px");

    const selectedCount = container.querySelector(".MuiDataGrid-selectedRowCount") as HTMLElement;
    expect(getComputedStyle(selectedCount).paddingLeft).toBe("40px");

    const scroller = container.querySelector(".MuiDataGrid-virtualScroller") as HTMLElement;
    expect(getComputedStyle(scroller).backgroundColor).toBe("rgb(252, 252, 252)");

    const lastRowCell = container.querySelector('.MuiDataGrid-row[data-id="3"] .MuiDataGrid-cell:not(.MuiDataGrid-cellCheckbox)') as HTMLElement;
    expect(getComputedStyle(lastRowCell).borderBottomWidth).toBe("0px");
  });

  it("isolates internal Buttons and IconButtons from host theme MuiButton/MuiIconButton defaultProps (#37)", () => {
    const hostileTheme = createTheme({
      components: {
        MuiButton: {
          defaultProps: {
            variant: "contained",
            color: "primary",
            disableElevation: true,
          },
        },
        MuiIconButton: {
          defaultProps: {
            color: "primary",
          },
        },
      },
    });

    const { container } = render(
      <ThemeProvider theme={hostileTheme}>
        <OmniGrid
          rows={ROWS}
          columns={COLUMNS}
          showToolbar
          disableVirtualization
        />
      </ThemeProvider>
    );

    // Toolbar buttons & footer/header IconButtons
    const toolbarBtns = container.querySelectorAll(".MuiDataGrid-toolbarContainer .MuiButton-root");
    expect(toolbarBtns.length).toBe(4); // Columns, Filters, Density, Export
    toolbarBtns.forEach((btn) => {
      expect(btn).not.toHaveClass("MuiButton-contained");
      expect(btn).toHaveClass("MuiButton-text");
    });

    container.querySelectorAll(".MuiIconButton-root").forEach((iconBtn) => {
      expect(iconBtn).not.toHaveClass("MuiIconButton-colorPrimary");
    });

    // Columns panel buttons (Hide all / Show all)
    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    const colPanelBtns = document.body.querySelectorAll(".MuiPopover-root .MuiButton-root");
    expect(colPanelBtns.length).toBeGreaterThanOrEqual(2);
    colPanelBtns.forEach((btn) => {
      expect(btn).not.toHaveClass("MuiButton-contained");
      expect(btn).toHaveClass("MuiButton-text");
    });

    // Close Columns popover before opening Filters popover
    fireEvent.keyDown(screen.getByRole("button", { name: "Hide all" }), { key: "Escape" });

    // Filters panel buttons & remove filter IconButton
    fireEvent.click(screen.getByRole("button", { name: /Filters/i }));
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    document.body.querySelectorAll(".MuiPopover-root .MuiButton-root").forEach((btn) => {
      expect(btn).not.toHaveClass("MuiButton-contained");
      expect(btn).toHaveClass("MuiButton-text");
    });
    const removeFilterBtn = screen.getByLabelText("Remove filter");
    expect(removeFilterBtn).not.toHaveClass("MuiIconButton-colorPrimary");
  });
});
