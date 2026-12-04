import { describe, expect, it } from "vitest";
import { buildCsvString, buildXlsxBytes } from "../engine/export";
import { computeGridRows } from "../engine/pipeline";
import type { GridColDef } from "../engine/types";
import { computeVirtualWindow } from "../engine/virtualizer";

interface Employee {
  id: number;
  name: string;
  dept: string;
  salary: number;
  active: boolean;
  path?: string[];
}

const COLUMNS: GridColDef<Employee>[] = [
  { field: "name", headerName: "Name", type: "string" },
  { field: "dept", headerName: "Department", type: "singleSelect" },
  { field: "salary", headerName: "Salary", type: "number" },
  { field: "active", headerName: "Active", type: "boolean" },
];

const ROWS: Employee[] = [
  { id: 1, name: "Alice", dept: "Engineering", salary: 120000, active: true },
  { id: 2, name: "Bob", dept: "Sales", salary: 85000, active: false },
  { id: 3, name: "Charlie", dept: "Engineering", salary: 140000, active: true },
  { id: 4, name: "Diana", dept: "Sales", salary: 95000, active: true },
];

describe("Data Pipeline (computeGridRows)", () => {
  it("filters by column operator and quickFilter", () => {
    const res = computeGridRows({
      rows: ROWS,
      columns: COLUMNS,
      filterModel: {
        items: [{ field: "salary", operator: ">", value: 90000 }],
        quickFilterValues: ["eng"],
      },
    });
    expect(res.visibleRows.map((n) => n.row.name)).toEqual([
      "Alice",
      "Charlie",
    ]);
  });

  it("supports multi-column sorting", () => {
    const res = computeGridRows({
      rows: ROWS,
      columns: COLUMNS,
      sortModel: [
        { field: "dept", sort: "asc" },
        { field: "salary", sort: "desc" },
      ],
    });
    expect(res.visibleRows.map((n) => n.row.name)).toEqual([
      "Charlie",
      "Alice",
      "Diana",
      "Bob",
    ]);
  });

  it("paginates client-side rows", () => {
    const res = computeGridRows({
      rows: ROWS,
      columns: COLUMNS,
      pagination: true,
      paginationModel: { page: 1, pageSize: 2 },
    });
    expect(res.totalRowCount).toBe(4);
    expect(res.visibleRows.map((n) => n.id)).toEqual([3, 4]);
  });

  it("synthesizes row groups and computes aggregations", () => {
    const expanded = new Set<string | number>(["group:dept=Engineering"]);
    const res = computeGridRows({
      rows: ROWS,
      columns: COLUMNS,
      rowGroupingModel: ["dept"],
      aggregationModel: { salary: "sum" },
      expandedRowIds: expanded,
    });

    expect(res.visibleRows[0].type).toBe("group");
    expect(res.visibleRows[0].groupingKey).toBe("Engineering");
    expect(res.visibleRows[0].aggregatedValues?.salary).toBe(260000);
    // Engineering expanded (2 children) + Sales collapsed
    expect(res.visibleRows).toHaveLength(4);
    expect(res.footerAggregations.salary).toBe(440000);
  });

  it("builds tree data hierarchy with default expansion", () => {
    const treeRows = [
      { id: 1, name: "CEO", dept: "Exec", salary: 200, active: true, path: ["CEO"] },
      {
        id: 2,
        name: "VP Eng",
        dept: "Eng",
        salary: 150,
        active: true,
        path: ["CEO", "VP Eng"],
      },
      {
        id: 3,
        name: "Dev",
        dept: "Eng",
        salary: 100,
        active: true,
        path: ["CEO", "VP Eng", "Dev"],
      },
    ];
    const res = computeGridRows({
      rows: treeRows,
      columns: COLUMNS,
      treeData: true,
      getTreeDataPath: (r) => r.path!,
      defaultGroupingExpansionDepth: -1,
    });
    expect(res.visibleRows.map((n) => n.depth)).toEqual([0, 1, 2]);
  });

  it("handles pinned top and bottom rows separately from pagination", () => {
    const res = computeGridRows({
      rows: ROWS,
      columns: COLUMNS,
      pagination: true,
      paginationModel: { page: 0, pageSize: 2 },
      pinnedRows: {
        top: [{ id: 99, name: "Top", dept: "Exec", salary: 0, active: true }],
        bottom: [{ id: 100, name: "Total", dept: "Exec", salary: 440000, active: true }],
      },
    });
    expect(res.pinnedTopNodes).toHaveLength(1);
    expect(res.pinnedBottomNodes).toHaveLength(1);
    expect(res.visibleRows).toHaveLength(2);
  });
});

describe("Virtualizer (computeVirtualWindow)", () => {
  it("computes visible slice with overscan", () => {
    const win = computeVirtualWindow({
      itemCount: 1000,
      scrollOffset: 500,
      viewportSize: 200,
      overscanPx: 50,
      getItemSize: () => 50,
    });
    expect(win.totalSize).toBe(50000);
    expect(win.items[0].index).toBe(9); // (500 - 50) / 50 = 9
    expect(win.items[win.items.length - 1].index).toBe(15); // (500 + 200 + 50) / 50 = 15
    expect(win.offsetBefore).toBe(450);
  });

  it("returns all items when disabled", () => {
    const win = computeVirtualWindow({
      itemCount: 5,
      scrollOffset: 0,
      viewportSize: 50,
      getItemSize: () => 40,
      disabled: true,
    });
    expect(win.items).toHaveLength(5);
    expect(win.offsetBefore).toBe(0);
    expect(win.offsetAfter).toBe(0);
  });
});

describe("Exporters", () => {
  it("builds RFC 4180 CSV string", () => {
    const pipeline = computeGridRows({ rows: ROWS.slice(0, 2), columns: COLUMNS });
    const csv = buildCsvString(pipeline.visibleRows, COLUMNS, COLUMNS, {
      utf8WithBom: false,
    });
    expect(csv).toBe(
      "Name,Department,Salary,Active\r\nAlice,Engineering,120000,true\r\nBob,Sales,85000,false"
    );
  });

  it("builds a valid ZIP/OOXML .xlsx byte array", () => {
    const pipeline = computeGridRows({ rows: ROWS.slice(0, 2), columns: COLUMNS });
    const bytes = buildXlsxBytes(pipeline.visibleRows, COLUMNS, COLUMNS);
    // PKZIP local file header signature: 0x50 0x4b 0x03 0x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
    expect(bytes.length).toBeGreaterThan(500);
  });
});
