import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Stack,
  ThemeProvider,
  Typography,
  createTheme,
  useTheme,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import {
  GRID_CHECKBOX_SELECTION_COL_DEF,
  GRID_CHECKBOX_SELECTION_FIELD,
  GridCell,
  OmniGrid,
  omniGridClasses,
  type GridApi,
  type GridCellProps,
  type GridColDef,
  type GridDataSource,
  type GridPinnedColumnFields,
  type GridRowSelectionModel,
} from "../index";

interface Employee {
  id: number;
  name: string;
  department: string;
  role: string;
  salary: number;
  active: boolean;
  joined: string;
}

const EMPLOYEES: Employee[] = Array.from({ length: 120 }, (_, i) => {
  const depts = ["Engineering", "Product", "Design", "Sales", "Operations"];
  const roles = ["Senior", "Staff", "Lead", "Associate", "Manager"];
  return {
    id: i + 1,
    name: `Employee ${i + 1}`,
    department: depts[i % depts.length],
    role: roles[i % roles.length],
    salary: 70000 + ((i * 7351) % 95000),
    active: i % 4 !== 0,
    joined: `202${i % 5}-0${(i % 9) + 1}-15`,
  };
});

const COLUMNS: GridColDef<Employee>[] = [
  { field: "id", headerName: "ID", width: 65, type: "number" },
  { field: "name", headerName: "Name", width: 135, editable: true },
  {
    field: "department",
    headerName: "Department",
    width: 130,
    type: "singleSelect",
    valueOptions: ["Engineering", "Product", "Design", "Sales", "Operations"],
    editable: true,
  },
  { field: "role", headerName: "Role", width: 110, editable: true },
  {
    field: "salary",
    headerName: "Salary",
    width: 110,
    type: "number",
    editable: true,
    valueFormatter: (v) =>
      typeof v === "number" ? `$${v.toLocaleString()}` : "",
  },
  {
    field: "active",
    headerName: "Active",
    width: 85,
    type: "boolean",
    editable: true,
  },
  { field: "joined", headerName: "Joined", width: 115, type: "date" },
];

const meta: Meta<typeof OmniGrid<Employee>> = {
  title: "Components/OmniGrid",
  component: OmniGrid,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A production-grade React & MUI Data Grid with virtualization, column/row pinning, tree data, row grouping, aggregation, master-detail panels, cell range selection, inline editing, and CSV/Excel/Print export.",
      },
    },
  },
  argTypes: {
    rows: {
      description: "Array of row data objects. Each row requires a unique `id` or `getRowId`.",
      table: { category: "Data" },
    },
    columns: {
      description: "Column definitions (`GridColDef[]`) controlling field mapping, sizing, formatting, sorting, filtering, and editing.",
      table: { category: "Data" },
    },
    loading: {
      control: "boolean",
      description: "Displays the loading overlay when `true`.",
      table: { category: "Data", defaultValue: { summary: "false" } },
    },
    density: {
      control: "select",
      options: ["compact", "standard", "comfortable"],
      description: "Controls row and header vertical spacing.",
      table: { category: "Layout", defaultValue: { summary: '"standard"' } },
    },
    autoHeight: {
      control: "boolean",
      description: "Sizes the grid height automatically to fit all rows.",
      table: { category: "Layout", defaultValue: { summary: "false" } },
    },
    showCellVerticalBorder: {
      control: "boolean",
      description: "Renders vertical borders between body cells.",
      table: { category: "Layout", defaultValue: { summary: "false" } },
    },
    showColumnVerticalBorder: {
      control: "boolean",
      description: "Renders vertical borders between column headers.",
      table: { category: "Layout", defaultValue: { summary: "false" } },
    },
    showToolbar: {
      control: "boolean",
      description: "Shows the built-in toolbar (Columns, Filters, Density, Export, Quick Filter).",
      table: { category: "Toolbar & Footer", defaultValue: { summary: "false" } },
    },
    hideFooter: {
      control: "boolean",
      description: "Hides the entire footer bar.",
      table: { category: "Toolbar & Footer", defaultValue: { summary: "false" } },
    },
    pagination: {
      control: "boolean",
      description: "Enables client-side or server-side pagination.",
      table: { category: "Pagination", defaultValue: { summary: "false" } },
    },
    checkboxSelection: {
      control: "boolean",
      description: "Adds a leading checkbox column for multi-row selection.",
      table: { category: "Selection", defaultValue: { summary: "false" } },
    },
    cellSelection: {
      control: "boolean",
      description: "Enables rectangular cell range selection via click, Shift+click, or drag.",
      table: { category: "Selection", defaultValue: { summary: "false" } },
    },
    headerFilters: {
      control: "boolean",
      description: "Renders inline filter inputs beneath every column header.",
      table: { category: "Filtering & Sorting", defaultValue: { summary: "false" } },
    },
    disableColumnSorting: {
      control: "boolean",
      description: "Disables sorting across all columns.",
      table: { category: "Filtering & Sorting", defaultValue: { summary: "false" } },
    },
    disableColumnFilter: {
      control: "boolean",
      description: "Disables filtering across all columns.",
      table: { category: "Filtering & Sorting", defaultValue: { summary: "false" } },
    },
    treeData: {
      control: "boolean",
      description: "Enables hierarchical tree rendering using `getTreeDataPath`.",
      table: { category: "Hierarchy & Grouping", defaultValue: { summary: "false" } },
    },
  },
};

export default meta;
type Story = StoryObj<typeof OmniGrid<Employee>>;

export const BasicUsage: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 12),
    columns: COLUMNS,
    pagination: true,
    checkboxSelection: true,
    initialState: {
      pagination: { paginationModel: { page: 0, pageSize: 5 } },
    },
  },
};

export const KitchenSink: Story = {
  args: {
    rows: EMPLOYEES,
    columns: COLUMNS,
    pagination: true,
    checkboxSelection: true,
    showToolbar: true,
    headerFilters: true,
    cellSelection: true,
    initialState: {
      pagination: { paginationModel: { page: 0, pageSize: 25 } },
      pinnedColumns: { left: ["name"], right: ["salary"] },
      aggregation: { model: { salary: "avg" } },
    },
  },
};

export const SortingAndFiltering: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 40),
    columns: COLUMNS,
    showToolbar: true,
    headerFilters: true,
    pagination: true,
    initialState: {
      sorting: {
        sortModel: [
          { field: "department", sort: "asc" },
          { field: "salary", sort: "desc" },
        ],
      },
      filter: {
        filterModel: {
          items: [{ field: "salary", operator: ">", value: 90000 }],
        },
      },
      pagination: { paginationModel: { page: 0, pageSize: 10 } },
    },
  },
};

export const InlineEditing: Story = {
  render: () => {
    const [lastUpdate, setLastUpdate] = useState<string | null>(null);
    return (
      <Stack spacing={2}>
        {lastUpdate && <Alert severity="success">{lastUpdate}</Alert>}
        <OmniGrid
          rows={EMPLOYEES.slice(0, 12)}
          columns={COLUMNS}
          processRowUpdate={(newRow, oldRow) => {
            setLastUpdate(
              `Updated row #${newRow.id}: ${JSON.stringify(oldRow.name)} -> ${JSON.stringify(newRow.name)}, salary $${newRow.salary}`
            );
            return newRow;
          }}
        />
      </Stack>
    );
  },
};

export const CellRangeSelection: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 15),
    columns: COLUMNS,
    cellSelection: true,
    showToolbar: true,
    showCellVerticalBorder: true,
  },
};

export const RowGroupingAndAggregation: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 30),
    columns: COLUMNS,
    showToolbar: true,
    rowGroupingModel: ["department"],
    aggregationModel: { salary: "sum", active: "size" },
    defaultGroupingExpansionDepth: 1,
  },
};

export const TreeDataHierarchy: Story = {
  render: () => {
    const treeRows = [
      { id: 1, hierarchy: ["Company"], title: "HQ", headcount: 120 },
      {
        id: 2,
        hierarchy: ["Company", "Engineering"],
        title: "Core Platform",
        headcount: 65,
      },
      {
        id: 3,
        hierarchy: ["Company", "Engineering", "Frontend"],
        title: "UI Systems",
        headcount: 25,
      },
      {
        id: 4,
        hierarchy: ["Company", "Engineering", "Backend"],
        title: "API & Data",
        headcount: 40,
      },
      {
        id: 5,
        hierarchy: ["Company", "Design"],
        title: "Product Design",
        headcount: 18,
      },
    ];
    const cols: GridColDef[] = [
      { field: "title", headerName: "Division", width: 200 },
      { field: "headcount", headerName: "Headcount", width: 140, type: "number" },
    ];
    return (
      <OmniGrid
        rows={treeRows}
        columns={cols}
        treeData
        getTreeDataPath={(r) => r.hierarchy}
        defaultGroupingExpansionDepth={-1}
        aggregationModel={{ headcount: "sum" }}
        groupingColDef={{ headerName: "Organization", width: 260 }}
      />
    );
  },
};

export const MasterDetail: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 15),
    columns: COLUMNS,
    getDetailPanelContent: ({ row }) => (
      <Box sx={{ p: 1 }}>
        <Typography variant="subtitle2" gutterBottom>
          Employee Dossier: {row.name}
        </Typography>
        <Chip label={row.department} size="small" sx={{ mr: 1 }} />
        <Chip label={row.role} size="small" variant="outlined" />
      </Box>
    ),
  },
};

export const PinnedRowsAndColumnGroups: Story = {
  args: {
    rows: EMPLOYEES.slice(0, 20),
    columns: COLUMNS,
    showCellVerticalBorder: true,
    showColumnVerticalBorder: true,
    pinnedColumns: { left: ["id", "name"], right: ["salary"] },
    pinnedRows: {
      top: [
        {
          id: 999,
          name: "Executive Lead (Pinned Top)",
          department: "Engineering",
          role: "VP",
          salary: 210000,
          active: true,
          joined: "2020-01-01",
        },
      ],
      bottom: [
        {
          id: 1000,
          name: "Benchmark (Pinned Bottom)",
          department: "All",
          role: "Target",
          salary: 115000,
          active: true,
          joined: "2025-01-01",
        },
      ],
    },
    columnGroupingModel: [
      {
        groupId: "identity",
        headerName: "Identity",
        children: [{ field: "id" }, { field: "name" }],
      },
      {
        groupId: "org",
        headerName: "Organization & Compensation",
        children: [{ field: "department" }, { field: "role" }, { field: "salary" }],
      },
    ],
  },
};

export const ServerSideDataSource: Story = {
  render: () => {
    const dataSource: GridDataSource<Employee> = {
      getRows: async ({ paginationModel, sortModel }) => {
        await new Promise((r) => setTimeout(r, 350));
        const data = [...EMPLOYEES];
        if (sortModel.length > 0) {
          const { field, sort } = sortModel[0];
          data.sort((a: any, b: any) => {
            const cmp = String(a[field]).localeCompare(String(b[field]), undefined, {
              numeric: true,
            });
            return sort === "desc" ? -cmp : cmp;
          });
        }
        const start = paginationModel.page * paginationModel.pageSize;
        return {
          rows: data.slice(start, start + paginationModel.pageSize),
          rowCount: data.length,
        };
      },
    };

    return (
      <OmniGrid
        rows={[]}
        columns={COLUMNS}
        pagination
        dataSource={dataSource}
        initialState={{
          pagination: { paginationModel: { page: 0, pageSize: 10 } },
        }}
      />
    );
  },
};

export const CustomCellsAndActions: Story = {
  render: () => {
    const [rows, setRows] = useState(EMPLOYEES.slice(0, 8));
    const customCols: GridColDef<Employee>[] = [
      { field: "id", headerName: "ID", width: 65, type: "number" },
      { field: "name", headerName: "Employee", width: 160 },
      {
        field: "department",
        headerName: "Department",
        width: 140,
        renderCell: ({ value }) => (
          <Chip label={String(value)} size="small" color="primary" variant="outlined" />
        ),
      },
      {
        field: "salary",
        headerName: "Salary Band",
        width: 170,
        type: "number",
        renderCell: ({ value }) => {
          const pct = Math.min(100, Math.round((Number(value) / 165000) * 100));
          return (
            <Stack spacing={0.5} sx={{ width: "100%" }}>
              <Typography variant="caption">${Number(value).toLocaleString()}</Typography>
              <LinearProgress variant="determinate" value={pct} sx={{ height: 5, borderRadius: 3 }} />
            </Stack>
          );
        },
      },
      {
        field: "actions",
        headerName: "Actions",
        type: "actions",
        width: 110,
        getActions: ({ id }) => [
          <Button
            key="edit"
            size="small"
            sx={{ minWidth: 0, p: 0.5 }}
            onClick={() => alert(`Inspecting employee #${id}`)}
          >
            <EditIcon fontSize="small" />
          </Button>,
          <Button
            key="delete"
            size="small"
            color="error"
            sx={{ minWidth: 0, p: 0.5 }}
            onClick={() => setRows((prev) => prev.filter((r) => r.id !== id))}
          >
            <DeleteOutlinedIcon fontSize="small" />
          </Button>,
        ],
      },
    ];

    return <OmniGrid rows={rows} columns={customCols} density="comfortable" />;
  },
};

export const ImperativeApiAndExport: Story = {
  render: () => {
    const apiRef = useRef<GridApi | null>(null);
    return (
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Button
            variant="outlined"
            size="small"
            onClick={() => apiRef.current?.exportDataAsCsv()}
          >
            Export CSV
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => apiRef.current?.exportDataAsExcel()}
          >
            Export Excel (.xlsx)
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() =>
              apiRef.current?.setQuickFilterValues(["Engineering"])
            }
          >
            Filter: Engineering
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => apiRef.current?.setQuickFilterValues([])}
          >
            Clear Filter
          </Button>
        </Stack>
        <OmniGrid
          apiRef={apiRef}
          rows={EMPLOYEES.slice(0, 25)}
          columns={COLUMNS}
          checkboxSelection
          pagination
        />
      </Stack>
    );
  },
};

export const ClassesAndThemeCustomization: Story = {
  render: () => (
    <Box
      sx={{
        "& .my-brand-grid": {
          borderColor: "primary.main",
          borderWidth: 2,
        },
        [`& .${omniGridClasses.columnHeaders}`]: {
          bgcolor: "action.hover",
        },
        "& .my-brand-row:nth-of-type(even)": {
          bgcolor: "action.hover",
        },
      }}
    >
      <OmniGrid
        rows={EMPLOYEES.slice(0, 6)}
        columns={COLUMNS.slice(0, 4)}
        showToolbar
        pagination
        initialState={{
          pagination: { paginationModel: { page: 0, pageSize: 5 } },
        }}
        classes={{
          root: "my-brand-grid",
          row: "my-brand-row",
          cell: "my-brand-cell",
          toolbarContainer: "my-brand-toolbar",
        }}
      />
    </Box>
  ),
};

export const V9CompatibilityAndPinnedCheckbox: Story = {
  render: () => {
    const [loading, setLoading] = useState(false);
    const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({
      type: "include",
      ids: new Set([1, 2]),
    });

    const cols: GridColDef<Employee>[] = [
      { ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 },
      { field: "name", headerName: "Name", width: 200, display: "flex", sortable: false },
      { field: "department", headerName: "Department", width: 160, display: "flex" },
      { field: "role", headerName: "Role", width: 180, display: "block" },
      {
        field: "salary",
        headerName: "Salary",
        width: 140,
        type: "number",
        valueFormatter: (v) => (v ? `$${Number(v).toLocaleString()}` : "-"),
      },
      { field: "location", headerName: "Location", width: 180 },
    ];

    return (
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Button
            size="small"
            variant="outlined"
            onClick={() => setLoading((prev) => !prev)}
          >
            {loading ? "Stop Loading" : "Simulate Linear Loading"}
          </Button>
          <Typography variant="body2" color="text.secondary">
            Selected ({selectionModel.type}): {Array.from(selectionModel.ids).join(", ") || "none"} · Hold Shift + Mouse Wheel to scroll sideways
          </Typography>
        </Stack>
        <OmniGrid
          rows={EMPLOYEES.slice(0, 12)}
          columns={cols}
          rowCount={50}
          paginationMode="server"
          initialState={{ pagination: { paginationModel: { pageSize: 20 } } }}
          pageSizeOptions={[20]}
          checkboxSelection
          loading={loading}
          rowHeight={46}
          columnHeaderHeight={42}
          pinnedColumns={{ left: [GRID_CHECKBOX_SELECTION_FIELD, "name"] }}
          rowSelectionModel={selectionModel}
          onRowSelectionModelChange={setSelectionModel}
          slots={{
            cell: (cellProps: GridCellProps) =>
              cellProps.column.field === "name" ? (
                <GridCell {...cellProps}>
                  <Typography variant="body2" color="primary" sx={{ fontWeight: 600 }}>
                    {cellProps.row.name}
                  </Typography>
                </GridCell>
              ) : (
                <GridCell {...cellProps} />
              ),
            footer: () => null,
          }}
        />
      </Stack>
    );
  },
};

export const ColumnMenuAndPinnedControl: Story = {
  render: () => {
    const [pinnedColumns, setPinnedColumns] = useState<GridPinnedColumnFields>({
      left: [GRID_CHECKBOX_SELECTION_FIELD, "name"],
      right: [],
    });

    const cols: GridColDef<Employee>[] = [
      { ...GRID_CHECKBOX_SELECTION_COL_DEF, width: 52 },
      { field: "name", headerName: "Name", width: 180, sortable: false },
      { field: "department", headerName: "Department", width: 170, sortable: false },
      { field: "role", headerName: "Role", width: 160, sortable: false },
      { field: "salary", headerName: "Salary", width: 140, type: "number", sortable: false },
      { field: "joined", headerName: "Joined", width: 150, sortable: false },
    ];

    return (
      <Stack spacing={1.5} sx={{ height: 420 }}>
        <Typography variant="body2" color="text.secondary">
          Open any column ⋮ menu to Pin left/right/Unpin, Filter, Hide column, or Manage columns. Left pinned: {pinnedColumns.left?.join(", ") || "none"} · Right pinned: {pinnedColumns.right?.join(", ") || "none"}
        </Typography>
        <OmniGrid
          rows={EMPLOYEES.slice(0, 15)}
          columns={cols}
          checkboxSelection
          pinnedColumns={pinnedColumns}
          onPinnedColumnsChange={setPinnedColumns}
          hideFooter
        />
      </Stack>
    );
  },
};

export const MuiDataGridThemeOverrides: Story = {
  render: () => {
    const outerTheme = useTheme();
    const isDark = outerTheme.palette.mode === "dark";
    const partnerThemed = createTheme({
      palette: { mode: outerTheme.palette.mode },
      components: {
        MuiDataGrid: {
          defaultProps: {
            rowHeight: 50,
            columnHeaderHeight: 46,
            showToolbar: true,
          },
          styleOverrides: {
            root: ({ theme }) => ({
              border: 0,
              color: theme.palette.text.primary,
              "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within": {
                outline: "none",
              },
            }),
            toolbarContainer: ({ theme }) => ({
              paddingRight: `${theme.spacing(3)} !important`,
              paddingLeft: `${theme.spacing(2)} !important`,
            }),
            columnHeaders: {
              backgroundColor: isDark ? "#232734" : "#F5F5F7",
            },
            columnHeader: ({ theme }) => ({
              "&:not(.MuiDataGrid-columnHeaderCheckbox)": {
                paddingLeft: theme.spacing(2.5),
                paddingRight: theme.spacing(2.5),
                "&:first-of-type": {
                  paddingLeft: theme.spacing(3),
                },
              },
              "&:last-of-type": {
                paddingRight: theme.spacing(3),
              },
            }),
            columnHeaderCheckbox: {
              maxWidth: "58px !important",
              minWidth: "58px !important",
            },
            columnHeaderTitleContainer: {
              padding: 0,
            },
            columnHeaderTitle: {
              fontSize: "0.75rem",
              letterSpacing: "0.17px",
              textTransform: "uppercase",
            },
            columnSeparator: ({ theme }) => ({
              color: theme.palette.divider,
            }),
            row: {
              "&:last-child": {
                "& .MuiDataGrid-cell": {
                  borderBottom: 0,
                },
              },
            },
            cell: ({ theme }) => ({
              borderColor: theme.palette.divider,
              "&:not(.MuiDataGrid-cellCheckbox)": {
                paddingLeft: theme.spacing(2.5),
                paddingRight: theme.spacing(2.5),
                "&:first-of-type": {
                  paddingLeft: theme.spacing(3),
                },
              },
              "&:last-of-type": {
                paddingRight: theme.spacing(3),
              },
              "&:focus, &:focus-within": {
                outline: "none",
              },
            }),
            cellCheckbox: {
              maxWidth: "58px !important",
              minWidth: "58px !important",
            },
            editInputCell: ({ theme }) => ({
              padding: 0,
              color: theme.palette.text.primary,
              "& .MuiInputBase-input": {
                padding: 0,
              },
            }),
            footerContainer: ({ theme }) => ({
              borderTop: `1px solid ${theme.palette.divider}`,
            }),
            selectedRowCount: ({ theme }) => ({
              margin: 0,
              paddingLeft: theme.spacing(2.5),
              paddingRight: theme.spacing(2.5),
            }),
          },
        },
      },
    });

    const cols: GridColDef<Employee>[] = [
      { field: "name", headerName: "Name", width: 180, editable: true },
      { field: "department", headerName: "Department", width: 170 },
      { field: "role", headerName: "Role", width: 150 },
      { field: "salary", headerName: "Salary", width: 140, type: "number" },
      { field: "joined", headerName: "Joined", width: 140 },
    ];

    return (
      <Stack spacing={1.5} sx={{ height: 480 }}>
        <Typography variant="body2" color="text.secondary">
          Styled entirely through <code>theme.components.MuiDataGrid</code>{" "}
          (header fill, uppercase 0.75rem titles, 58px checkbox column, borderless
          root/last row).
        </Typography>
        <ThemeProvider theme={partnerThemed}>
          <OmniGrid
            rows={EMPLOYEES.slice(0, 8)}
            columns={cols}
            checkboxSelection
            pageSizeOptions={[8]}
          />
        </ThemeProvider>
      </Stack>
    );
  },
};

export const HostThemeButtonDefaultsIsolation: Story = {
  render: () => {
    const outerTheme = useTheme();
    const hostileTheme = createTheme({
      palette: { mode: outerTheme.palette.mode },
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
    return (
      <Stack spacing={1.5} sx={{ height: 460 }}>
        <Typography variant="body2" color="text.secondary">
          Theme sets MuiButton.defaultProps = contained/primary and MuiIconButton.defaultProps = primary. Toolbar and panel buttons keep explicit text variant and default IconButton colors:
        </Typography>
        <ThemeProvider theme={hostileTheme}>
          <OmniGrid
            rows={EMPLOYEES.slice(0, 12)}
            columns={COLUMNS}
            showToolbar
            checkboxSelection
            pageSizeOptions={[5, 10]}
            initialState={{ pagination: { paginationModel: { page: 0, pageSize: 5 } } }}
          />
        </ThemeProvider>
      </Stack>
    );
  },
};
