import type { Meta, StoryObj } from "@storybook/react";
import { Box, Chip, Typography } from "@mui/material";
import { OmniGrid } from "../components/OmniGrid";
import type { GridColDef } from "../engine/types";

const meta: Meta<typeof OmniGrid<Employee>> = {
  title: "Components/OmniGrid",
  component: OmniGrid,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof OmniGrid<Employee>>;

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
  { field: "id", headerName: "ID", width: 70, type: "number" },
  { field: "name", headerName: "Name", width: 160, editable: true },
  {
    field: "department",
    headerName: "Department",
    width: 150,
    type: "singleSelect",
    valueOptions: ["Engineering", "Product", "Design", "Sales", "Operations"],
    editable: true,
  },
  { field: "role", headerName: "Role", width: 130, editable: true },
  {
    field: "salary",
    headerName: "Salary",
    width: 130,
    type: "number",
    editable: true,
    valueFormatter: (v) =>
      typeof v === "number" ? `$${v.toLocaleString()}` : "",
  },
  {
    field: "active",
    headerName: "Active",
    width: 100,
    type: "boolean",
    editable: true,
  },
  { field: "joined", headerName: "Joined", width: 130, type: "date" },
];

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
