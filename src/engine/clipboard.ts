import { formatCellValue, getCellValue } from "./pipeline";
import { isRowSelectedInModel, type GridRowSelectionModelInput } from "./selection";
import type {
  GridCellSelectionModel,
  GridColDef,
  GridRowNode,
  GridValidRowModel,
} from "./types";

export function serializeSelectionToTsv<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  visibleColumns: readonly GridColDef<R>[],
  rowSelectionModel: GridRowSelectionModelInput,
  cellSelectionModel: GridCellSelectionModel,
  delimiter = "\t"
): string {
  const hasCellSelection = Object.keys(cellSelectionModel).some((rowId) =>
    Object.values(cellSelectionModel[rowId] ?? {}).some(Boolean)
  );

  if (hasCellSelection) {
    const lines: string[] = [];
    for (const node of nodes) {
      const rowCells = cellSelectionModel[node.id];
      if (!rowCells) continue;
      const selectedCols = visibleColumns.filter((c) => rowCells[c.field]);
      if (selectedCols.length === 0) continue;
      lines.push(
        selectedCols
          .map((col) => formatCellValue(getCellValue(node.row, col), node.row, col))
          .join(delimiter)
      );
    }
    return lines.join("\n");
  }

  const exportCols = visibleColumns.filter(
    (c) => c.type !== "actions" && !c.field.startsWith("__")
  );

  const lines: string[] = [];
  for (const node of nodes) {
    if (!isRowSelectedInModel(rowSelectionModel, node.id)) continue;
    lines.push(
      exportCols
        .map((col) => formatCellValue(getCellValue(node.row, col), node.row, col))
        .join(delimiter)
    );
  }
  return lines.join("\n");
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
}
