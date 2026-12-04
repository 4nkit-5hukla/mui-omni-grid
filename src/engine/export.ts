import { formatCellValue, getCellValue } from "./pipeline";
import type {
  GridColDef,
  GridCsvExportOptions,
  GridExcelExportOptions,
  GridPrintExportOptions,
  GridRowNode,
  GridValidRowModel,
} from "./types";

function escapeCsvCell(value: string, delimiter: string): string {
  const needsQuote =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r");
  if (!needsQuote) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

function selectExportColumns<R extends GridValidRowModel>(
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options?: { allColumns?: boolean; fields?: string[] }
): GridColDef<R>[] {
  const base = options?.allColumns ? allColumns : visibleColumns;
  const exportable = base.filter(
    (c) => c.disableExport !== true && c.type !== "actions" && !c.field.startsWith("__")
  );
  if (options?.fields && options.fields.length > 0) {
    const allowed = new Set(options.fields);
    return exportable.filter((c) => allowed.has(c.field));
  }
  return exportable;
}

export function buildCsvString<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options: GridCsvExportOptions = {}
): string {
  const delimiter = options.delimiter ?? ",";
  const includeHeaders = options.includeHeaders ?? true;
  const cols = selectExportColumns(allColumns, visibleColumns, options);

  const lines: string[] = [];
  if (includeHeaders) {
    lines.push(
      cols
        .map((c) => escapeCsvCell(c.headerName ?? c.field, delimiter))
        .join(delimiter)
    );
  }

  for (const node of nodes) {
    const rowCells = cols.map((col) => {
      if (node.type === "group") {
        if (col.field === node.groupingField) {
          return escapeCsvCell(String(node.groupingKey ?? ""), delimiter);
        }
        const agg = node.aggregatedValues?.[col.field];
        return escapeCsvCell(
          agg !== undefined && agg !== null ? String(agg) : "",
          delimiter
        );
      }
      const val = getCellValue(node.row, col);
      const formatted = formatCellValue(val, node.row, col);
      return escapeCsvCell(formatted, delimiter);
    });
    lines.push(rowCells.join(delimiter));
  }

  const body = lines.join("\r\n");
  return options.utf8WithBom !== false ? `\uFEFF${body}` : body;
}

function triggerDownload(blob: Blob, fileName: string): void {
  if (typeof document === "undefined" || typeof URL === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToCsv<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options: GridCsvExportOptions = {}
): string {
  const csv = buildCsvString(nodes, allColumns, visibleColumns, options);
  const fileName = options.fileName
    ? options.fileName.endsWith(".csv")
      ? options.fileName
      : `${options.fileName}.csv`
    : "omni-grid-export.csv";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, fileName);
  return csv;
}

// --- Zero-dependency OOXML (.xlsx) builder (uncompressed ZIP) ---

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colIndexToLetter(idx: number): string {
  let s = "";
  let n = idx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function createZipArchive(
  entries: Array<{ name: string; data: Uint8Array }>
): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  archive.set(eocd, pos);
  return archive;
}

export function buildXlsxBytes<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options: GridExcelExportOptions = {}
): Uint8Array {
  const includeHeaders = options.includeHeaders ?? true;
  const sheetName = escapeXml((options.sheetName ?? "Sheet1").slice(0, 31));
  const cols = selectExportColumns(allColumns, visibleColumns, options);

  const rowsXml: string[] = [];
  let rowNum = 1;

  if (includeHeaders) {
    const cells = cols
      .map((c, idx) => {
        const ref = `${colIndexToLetter(idx)}${rowNum}`;
        return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(c.headerName ?? c.field)}</t></is></c>`;
      })
      .join("");
    rowsXml.push(`<row r="${rowNum}">${cells}</row>`);
    rowNum++;
  }

  for (const node of nodes) {
    const cells = cols
      .map((col, idx) => {
        const ref = `${colIndexToLetter(idx)}${rowNum}`;
        let rawVal: unknown;
        if (node.type === "group") {
          rawVal =
            col.field === node.groupingField
              ? node.groupingKey
              : node.aggregatedValues?.[col.field];
        } else {
          rawVal = getCellValue(node.row, col);
        }

        if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
          return `<c r="${ref}"><v>${rawVal}</v></c>`;
        }
        const text =
          node.type === "group"
            ? rawVal !== undefined && rawVal !== null
              ? String(rawVal)
              : ""
            : formatCellValue(rawVal, node.row, col);
        return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(text)}</t></is></c>`;
      })
      .join("");
    rowsXml.push(`<row r="${rowNum}">${cells}</row>`);
    rowNum++;
  }

  const encoder = new TextEncoder();
  const files = [
    {
      name: "[Content_Types].xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
          `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/>` +
          `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
          `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
          `</Types>`
      ),
    },
    {
      name: "_rels/.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
          `</Relationships>`
      ),
    },
    {
      name: "xl/workbook.xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
          `<sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets>` +
          `</workbook>`
      ),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
          `</Relationships>`
      ),
    },
    {
      name: "xl/worksheets/sheet1.xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
          `<sheetData>${rowsXml.join("")}</sheetData>` +
          `</worksheet>`
      ),
    },
  ];

  return createZipArchive(files);
}

export function exportToExcel<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options: GridExcelExportOptions = {}
): Uint8Array {
  const bytes = buildXlsxBytes(nodes, allColumns, visibleColumns, options);
  const fileName = options.fileName
    ? options.fileName.endsWith(".xlsx")
      ? options.fileName
      : `${options.fileName}.xlsx`
    : "omni-grid-export.xlsx";
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, fileName);
  return bytes;
}

export function exportToPrint<R extends GridValidRowModel>(
  nodes: readonly GridRowNode<R>[],
  allColumns: readonly GridColDef<R>[],
  visibleColumns: readonly GridColDef<R>[],
  options: GridPrintExportOptions = {}
): void {
  if (typeof window === "undefined") return;
  const cols = selectExportColumns(allColumns, visibleColumns, {
    allColumns: options.allColumns,
  });

  const printWin = window.open("", "_blank", "width=960,height=720");
  if (!printWin) return;

  const ths = cols
    .map((c) => `<th>${escapeXml(c.headerName ?? c.field)}</th>`)
    .join("");
  const trs = nodes
    .map((node) => {
      const tds = cols
        .map((c) => {
          const val =
            node.type === "group"
              ? c.field === node.groupingField
                ? node.groupingKey
                : node.aggregatedValues?.[c.field]
              : formatCellValue(getCellValue(node.row, c), node.row, c);
          return `<td>${escapeXml(val !== undefined && val !== null ? String(val) : "")}</td>`;
        })
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");

  printWin.document.write(
    `<!DOCTYPE html><html><head><title>Print Grid</title>` +
      `<style>body{font-family:sans-serif;padding:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:6px 10px;text-align:left;font-size:12px}th{background:#f5f5f5;font-weight:600}</style>` +
      `</head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`
  );
  printWin.document.close();
  printWin.focus();
  printWin.print();
}
