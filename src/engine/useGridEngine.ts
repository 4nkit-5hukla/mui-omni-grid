import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GRID_CHECKBOX_SELECTION_FIELD } from "./checkboxColumn";
import { copyTextToClipboard, serializeSelectionToTsv } from "./clipboard";
import {
  buildCsvString,
  exportToCsv,
  exportToExcel,
  exportToPrint,
} from "./export";
import { computeGridRows, resolveRowId } from "./pipeline";
import {
  EMPTY_ROW_SELECTION_MODEL,
  isRowSelectedInModel,
  toggleRowInSelectionModel,
  type GridRowSelectionModelInput,
} from "./selection";
import type {
  GridAggregationModel,
  GridApi,
  GridCellSelectionModel,
  GridColDef,
  GridColumnVisibilityModel,
  GridDensity,
  GridFilterModel,
  GridPaginationModel,
  GridPinnedColumnFields,
  GridPinnedPosition,
  GridRowGroupingModel,
  GridRowId,
  GridSortModel,
  GridValidRowModel,
  OmniGridProps,
} from "./types";

function useControllableState<T>(
  controlled: T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void
): [T, (next: T | ((prev: T) => T)) => void] {
  const [uncontrolled, setUncontrolled] = useState<T>(defaultValue);
  const isControlled = controlled !== undefined;
  const value = isControlled ? controlled : uncontrolled;

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(value)
          : next;
      if (!isControlled) {
        setUncontrolled(resolved);
      }
      onChange?.(resolved);
    },
    [isControlled, onChange, value]
  );

  return [value, setValue];
}

export interface EditingCellState {
  id: GridRowId;
  field: string;
  value: any;
}

export function useGridEngine<R extends GridValidRowModel = GridValidRowModel>(
  props: OmniGridProps<R>,
  scrollToIndexesImpl?: (params: { rowIndex?: number; colIndex?: number }) => void,
  rootElementRef?: React.RefObject<HTMLDivElement | null>
) {
  const {
    rows: propRows,
    columns: propColumns,
    getRowId,
    apiRef,
    initialState,
    sortingMode = "client",
    filterMode = "client",
    paginationMode = "client",
    pagination: propPagination,
    rowCount: propRowCount,
    treeData = false,
    getTreeDataPath,
    groupingColDef,
    defaultGroupingExpansionDepth = 0,
    pinnedRows,
    aggregationFunctions,
    dataSource,
    onDataSourceError,
    processRowUpdate,
    onProcessRowUpdateError,
    onCellEditStart,
    onCellEditStop,
    onColumnWidthChange,
    onColumnOrderChange,
    clipboardCopyCellDelimiter = "\t",
    onClipboardCopy,
  } = props;

  // DataSource state (when lazy loading / server-side dataSource is used)
  const [dsRows, setDsRows] = useState<R[] | null>(null);
  const [dsRowCount, setDsRowCount] = useState<number | undefined>(undefined);
  const [dsLoading, setDsLoading] = useState(false);

  // Local row patches (from editing or apiRef.updateRows)
  const [rowOverrides, setRowOverrides] = useState<
    Record<string | number, Partial<R>>
  >({});

  // Models
  const [sortModel, setSortModel] = useControllableState<GridSortModel>(
    props.sortModel,
    initialState?.sorting?.sortModel ?? [],
    props.onSortModelChange
  );

  const [filterModel, setFilterModel] = useControllableState<GridFilterModel>(
    props.filterModel,
    initialState?.filter?.filterModel ?? { items: [], logicOperator: "and" },
    props.onFilterModelChange
  );

  const pagination =
    propPagination ??
    (paginationMode === "server" ||
      propRowCount !== undefined ||
      props.paginationModel !== undefined ||
      initialState?.pagination !== undefined);

  const initialPaginationModel: GridPaginationModel = {
    page: initialState?.pagination?.paginationModel?.page ?? 0,
    pageSize: initialState?.pagination?.paginationModel?.pageSize ?? 25,
  };

  const [paginationModel, setPaginationModel] =
    useControllableState<GridPaginationModel>(
      props.paginationModel,
      initialPaginationModel,
      props.onPaginationModelChange
    );

  const [rowSelectionModel, setRowSelectionModel] =
    useControllableState<GridRowSelectionModelInput>(
      props.rowSelectionModel,
      initialState?.rowSelection?.rowSelectionModel ?? EMPTY_ROW_SELECTION_MODEL,
      props.onRowSelectionModelChange as
        | ((next: GridRowSelectionModelInput) => void)
        | undefined
    );

  const [cellSelectionModel, setCellSelectionModel] =
    useControllableState<GridCellSelectionModel>(
      props.cellSelectionModel,
      {},
      props.onCellSelectionModelChange
    );

  const [columnVisibilityModel, setColumnVisibilityModel] =
    useControllableState<GridColumnVisibilityModel>(
      props.columnVisibilityModel,
      initialState?.columns?.columnVisibilityModel ?? {},
      props.onColumnVisibilityModelChange
    );

  const [pinnedColumns, setPinnedColumns] =
    useControllableState<GridPinnedColumnFields>(
      props.pinnedColumns,
      initialState?.pinnedColumns ?? { left: [], right: [] },
      props.onPinnedColumnsChange
    );

  const [density, setDensity] = useControllableState<GridDensity>(
    props.density,
    initialState?.density ?? "standard",
    props.onDensityChange
  );

  const [rowGroupingModel, setRowGroupingModel] =
    useControllableState<GridRowGroupingModel>(
      props.rowGroupingModel,
      initialState?.rowGrouping?.model ?? [],
      props.onRowGroupingModelChange
    );

  const [aggregationModel, setAggregationModel] =
    useControllableState<GridAggregationModel>(
      props.aggregationModel,
      initialState?.aggregation?.model ?? {},
      props.onAggregationModelChange
    );

  const [detailPanelExpandedRowIds, setDetailPanelExpandedRowIds] =
    useControllableState<GridRowId[]>(
      props.detailPanelExpandedRowIds,
      [],
      props.onDetailPanelExpandedRowIdsChange
    );

  // Column widths & order
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(
    () => {
      const init: Record<string, number> = {};
      if (initialState?.columns?.dimensions) {
        for (const [k, v] of Object.entries(initialState.columns.dimensions)) {
          init[k] = v.width;
        }
      }
      return init;
    }
  );
  const [orderedFields, setOrderedFields] = useState<string[]>(
    () =>
      initialState?.columns?.orderedFields ??
      propColumns.map((c) => c.field)
  );

  // Sync newly added columns into orderedFields
  useEffect(() => {
    setOrderedFields((prev) => {
      const existing = new Set(prev);
      const propSet = new Set(propColumns.map((c) => c.field));
      const kept = prev.filter((f) => propSet.has(f));
      const added = propColumns
        .map((c) => c.field)
        .filter((f) => !existing.has(f));
      if (added.length === 0 && kept.length === prev.length) return prev;
      return [...kept, ...added];
    });
  }, [propColumns]);

  // Tree / RowGroup expansion state
  const [expandedRowIds, setExpandedRowIds] = useState<Set<GridRowId>>(
    () => new Set()
  );

  // Editing cell state
  const [editingCell, setEditingCell] = useState<EditingCellState | null>(null);

  // Fetch from dataSource when models change
  useEffect(() => {
    if (!dataSource) return;
    let active = true;
    setDsLoading(true);
    dataSource
      .getRows({ paginationModel, sortModel, filterModel })
      .then((res) => {
        if (!active) return;
        setDsRows(res.rows);
        setDsRowCount(res.rowCount);
      })
      .catch((err) => {
        if (!active) return;
        onDataSourceError?.(err);
      })
      .finally(() => {
        if (active) setDsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dataSource, paginationModel, sortModel, filterModel, onDataSourceError]);

  const effectiveRows = useMemo(() => {
    const base = dsRows ?? propRows;
    if (Object.keys(rowOverrides).length === 0) return base;
    return base.map((r) => {
      const id = resolveRowId(r, getRowId);
      const patch = rowOverrides[id];
      return patch ? ({ ...r, ...patch } as R) : r;
    });
  }, [dsRows, propRows, rowOverrides, getRowId]);

  // Build ordered columns (including optional grouping column for treeData/rowGrouping)
  const allColumns = useMemo(() => {
    const colMap = new Map<string, GridColDef<R>>();
    for (const c of propColumns) {
      colMap.set(c.field, {
        ...c,
        width: columnWidths[c.field] ?? c.width,
      });
    }

    const ordered: GridColDef<R>[] = [];
    for (const f of orderedFields) {
      const col = colMap.get(f);
      if (col) ordered.push(col);
    }
    for (const c of propColumns) {
      if (!orderedFields.includes(c.field)) {
        ordered.push(colMap.get(c.field)!);
      }
    }

    if (treeData || rowGroupingModel.length > 0) {
      const groupCol: GridColDef<R> = {
        field: "__tree_data_group__",
        headerName: groupingColDef?.headerName ?? "Group",
        width: groupingColDef?.width ?? 220,
        sortable: false,
        filterable: false,
        editable: false,
        ...groupingColDef,
      };
      return [groupCol, ...ordered];
    }

    return ordered;
  }, [
    propColumns,
    columnWidths,
    orderedFields,
    treeData,
    rowGroupingModel.length,
    groupingColDef,
  ]);

  const hasCheckboxColumn = useMemo(
    () => allColumns.some((c) => c.field === GRID_CHECKBOX_SELECTION_FIELD),
    [allColumns]
  );

  const effectivePinnedColumns = useMemo<GridPinnedColumnFields>(() => {
    const left = pinnedColumns.left ?? [];
    const right = pinnedColumns.right ?? [];
    if (
      hasCheckboxColumn &&
      !left.includes(GRID_CHECKBOX_SELECTION_FIELD) &&
      !right.includes(GRID_CHECKBOX_SELECTION_FIELD)
    ) {
      return { left: [GRID_CHECKBOX_SELECTION_FIELD, ...left], right };
    }
    return { left, right };
  }, [hasCheckboxColumn, pinnedColumns]);

  const visibleColumns = useMemo(() => {
    const groupFields = new Set(rowGroupingModel);
    const filtered = allColumns.filter((c) => {
      if (columnVisibilityModel[c.field] === false) return false;
      if (groupFields.has(c.field)) return false;
      return true;
    });

    // Order by pinned left (respecting pinnedColumns.left order) -> center -> pinned right
    const leftFields = effectivePinnedColumns.left ?? [];
    const rightFields = effectivePinnedColumns.right ?? [];
    const leftSet = new Set(leftFields);
    const rightSet = new Set(rightFields);
    const byField = new Map(filtered.map((c) => [c.field, c]));

    const leftCols = leftFields
      .map((f) => byField.get(f))
      .filter((c): c is GridColDef<R> => Boolean(c));
    const rightCols = rightFields
      .map((f) => byField.get(f))
      .filter((c): c is GridColDef<R> => Boolean(c));
    const centerCols = filtered.filter(
      (c) => !leftSet.has(c.field) && !rightSet.has(c.field)
    );
    return [...leftCols, ...centerCols, ...rightCols];
  }, [allColumns, columnVisibilityModel, effectivePinnedColumns, rowGroupingModel]);

  // Run Data Pipeline
  const pipeline = useMemo(
    () =>
      computeGridRows({
        rows: effectiveRows,
        columns: allColumns,
        getRowId,
        filterModel,
        sortModel,
        pagination,
        paginationModel,
        sortingMode: dataSource ? "server" : sortingMode,
        filterMode: dataSource ? "server" : filterMode,
        paginationMode: dataSource ? "server" : paginationMode,
        rowCount: dsRowCount ?? propRowCount,
        treeData,
        getTreeDataPath,
        rowGroupingModel,
        aggregationModel,
        aggregationFunctions,
        expandedRowIds,
        defaultGroupingExpansionDepth,
        pinnedRows,
      }),
    [
      effectiveRows,
      allColumns,
      getRowId,
      filterModel,
      sortModel,
      pagination,
      paginationModel,
      dataSource,
      sortingMode,
      filterMode,
      paginationMode,
      dsRowCount,
      propRowCount,
      treeData,
      getTreeDataPath,
      rowGroupingModel,
      aggregationModel,
      aggregationFunctions,
      expandedRowIds,
      defaultGroupingExpansionDepth,
      pinnedRows,
    ]
  );

  // Actions
  const toggleRowExpansion = useCallback(
    (id: GridRowId) => {
      setExpandedRowIds((prev) => {
        const next = new Set(prev);
        const collapsedMarker = `__collapsed__:${id}`;
        if (next.has(id)) {
          next.delete(id);
          next.add(collapsedMarker);
        } else if (next.has(collapsedMarker)) {
          next.delete(collapsedMarker);
          next.add(id);
        } else {
          // Was controlled by defaultGroupingExpansionDepth; check current node
          const node = pipeline.visibleRows.find((n) => n.id === id);
          if (node?.isExpanded) {
            next.add(collapsedMarker);
          } else {
            next.add(id);
          }
        }
        return next;
      });
    },
    [pipeline.visibleRows]
  );

  const toggleDetailPanel = useCallback(
    (id: GridRowId) => {
      setDetailPanelExpandedRowIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setDetailPanelExpandedRowIds]
  );

  const startCellEditMode = useCallback(
    (params: { id: GridRowId; field: string }) => {
      const row = pipeline.rowLookup.get(params.id);
      const col = allColumns.find((c) => c.field === params.field);
      if (!row || !col) return;
      const val = col.valueGetter
        ? col.valueGetter(row[params.field], row, col)
        : row[params.field];
      setEditingCell({ id: params.id, field: params.field, value: val });
      onCellEditStart?.(params);
    },
    [pipeline.rowLookup, allColumns, onCellEditStart]
  );

  const stopCellEditMode = useCallback(
    async (params: {
      id: GridRowId;
      field: string;
      ignoreModifications?: boolean;
    }) => {
      if (!editingCell) return;
      const current = editingCell;
      setEditingCell(null);
      onCellEditStop?.({ id: params.id, field: params.field });

      if (params.ignoreModifications) return;

      const oldRow = pipeline.rowLookup.get(current.id);
      const col = allColumns.find((c) => c.field === current.field);
      if (!oldRow || !col) return;

      const parsedVal = col.valueParser
        ? col.valueParser(current.value, oldRow, col)
        : col.type === "number"
          ? current.value === "" || current.value === null
            ? null
            : Number(current.value)
          : current.value;

      const newRow = col.valueSetter
        ? col.valueSetter(parsedVal, oldRow, col)
        : ({ ...oldRow, [current.field]: parsedVal } as R);

      try {
        const finalRow = processRowUpdate
          ? await processRowUpdate(newRow, oldRow)
          : newRow;
        setRowOverrides((prev) => ({ ...prev, [current.id]: finalRow }));
      } catch (err) {
        onProcessRowUpdateError?.(err);
      }
    },
    [
      editingCell,
      onCellEditStop,
      pipeline.rowLookup,
      allColumns,
      processRowUpdate,
      onProcessRowUpdateError,
    ]
  );

  const setColumnWidth = useCallback(
    (field: string, width: number) => {
      const clamped = Math.max(40, width);
      setColumnWidths((prev) => ({ ...prev, [field]: clamped }));
      const col = allColumns.find((c) => c.field === field);
      if (col) onColumnWidthChange?.({ colDef: col, width: clamped });
    },
    [allColumns, onColumnWidthChange]
  );

  const setColumnOrder = useCallback(
    (fields: string[]) => {
      setOrderedFields(fields);
    },
    []
  );

  const moveColumn = useCallback(
    (field: string, targetIndex: number) => {
      setOrderedFields((prev) => {
        const idx = prev.indexOf(field);
        if (idx === -1 || targetIndex < 0 || targetIndex >= prev.length)
          return prev;
        const next = [...prev];
        const [removed] = next.splice(idx, 1);
        next.splice(targetIndex, 0, removed);
        return next;
      });
      onColumnOrderChange?.({ field, targetIndex });
    },
    [onColumnOrderChange]
  );

  const pinColumn = useCallback(
    (field: string, side: GridPinnedPosition | null) => {
      const current = effectivePinnedColumns;
      const leftWithoutField = (current.left ?? []).filter((f) => f !== field);
      const rightWithoutField = (current.right ?? []).filter((f) => f !== field);
      let nextLeft = leftWithoutField;
      const nextRight =
        side === "right" ? [...rightWithoutField, field] : rightWithoutField;
      if (side === "left") {
        nextLeft = [...leftWithoutField, field];
      }
      if (hasCheckboxColumn && nextLeft.includes(GRID_CHECKBOX_SELECTION_FIELD)) {
        nextLeft = [
          GRID_CHECKBOX_SELECTION_FIELD,
          ...nextLeft.filter((f) => f !== GRID_CHECKBOX_SELECTION_FIELD),
        ];
      }
      setPinnedColumns({ left: nextLeft, right: nextRight });
    },
    [effectivePinnedColumns, hasCheckboxColumn, setPinnedColumns]
  );

  const apiObj = useMemo<GridApi>(
    () => ({
      rootElementRef,
      getRow: <T extends GridValidRowModel = GridValidRowModel>(id: GridRowId) =>
        (pipeline.rowLookup.get(id) ?? null) as unknown as T | null,
      getAllRowIds: () => Array.from(pipeline.rowLookup.keys()),
      getSelectedRows: () => {
        const map = new Map<GridRowId, GridValidRowModel>();
        for (const [id, r] of pipeline.rowLookup.entries()) {
          if (isRowSelectedInModel(rowSelectionModel, id)) {
            map.set(id, r);
          }
        }
        return map;
      },
      getVisibleColumns: () => visibleColumns as GridColDef[],
      getAllColumns: () => allColumns as GridColDef[],
      setSortModel,
      setFilterModel,
      setQuickFilterValues: (values) =>
        setFilterModel((prev) => ({ ...prev, quickFilterValues: values })),
      setPaginationModel,
      setPage: (page) => setPaginationModel((prev) => ({ ...prev, page })),
      setPageSize: (pageSize) =>
        setPaginationModel((prev) => ({ ...prev, pageSize, page: 0 })),
      selectRow: (id, isSelected = true, resetSelection = false) => {
        setRowSelectionModel((prev) => {
          const base = resetSelection
            ? Array.isArray(prev)
              ? []
              : EMPTY_ROW_SELECTION_MODEL
            : prev;
          return toggleRowInSelectionModel(base, id, isSelected);
        });
      },
      selectRows: (ids, isSelected = true, resetSelection = false) => {
        setRowSelectionModel((prev) => {
          let next: GridRowSelectionModelInput = resetSelection
            ? Array.isArray(prev)
              ? []
              : EMPTY_ROW_SELECTION_MODEL
            : prev;
          for (const id of ids) {
            next = toggleRowInSelectionModel(next, id, isSelected);
          }
          return next;
        });
      },
      setRowSelectionModel,
      setCellSelectionModel,
      setColumnVisibility: (field, isVisible) =>
        setColumnVisibilityModel((prev) => ({ ...prev, [field]: isVisible })),
      setColumnVisibilityModel,
      setColumnWidth,
      setColumnOrder,
      pinColumn,
      setPinnedColumns,
      setDensity,
      setRowGroupingModel,
      setAggregationModel,
      toggleRowExpansion,
      toggleDetailPanel,
      startCellEditMode,
      stopCellEditMode: (p) => {
        void stopCellEditMode(p);
      },
      setEditCellValue: (p) => {
        setEditingCell((prev) =>
          prev && prev.id === p.id && prev.field === p.field
            ? { ...prev, value: p.value }
            : prev
        );
      },
      updateRows: (updates) => {
        setRowOverrides((prev) => {
          const next = { ...prev };
          for (const u of updates) {
            next[u.id] = { ...(next[u.id] ?? {}), ...u } as Partial<R>;
          }
          return next;
        });
      },
      exportDataAsCsv: (opts) =>
        exportToCsv(pipeline.visibleRows, allColumns, visibleColumns, opts),
      getDataAsCsv: (opts) =>
        buildCsvString(pipeline.visibleRows, allColumns, visibleColumns, opts),
      exportDataAsExcel: (opts) =>
        exportToExcel(pipeline.visibleRows, allColumns, visibleColumns, opts),
      exportDataAsPrint: (opts) =>
        exportToPrint(pipeline.visibleRows, allColumns, visibleColumns, opts),
      copySelectedToClipboard: async () => {
        const text = serializeSelectionToTsv(
          pipeline.visibleRows,
          visibleColumns,
          rowSelectionModel,
          cellSelectionModel,
          clipboardCopyCellDelimiter
        );
        if (text) {
          await copyTextToClipboard(text);
          onClipboardCopy?.(text);
        }
        return text;
      },
      scrollToIndexes: (p) => scrollToIndexesImpl?.(p),
    }),
    [
      pipeline,
      visibleColumns,
      allColumns,
      rowSelectionModel,
      cellSelectionModel,
      setSortModel,
      setFilterModel,
      setPaginationModel,
      setRowSelectionModel,
      setCellSelectionModel,
      setColumnVisibilityModel,
      setColumnWidth,
      setColumnOrder,
      pinColumn,
      setPinnedColumns,
      setDensity,
      setRowGroupingModel,
      setAggregationModel,
      toggleRowExpansion,
      toggleDetailPanel,
      startCellEditMode,
      stopCellEditMode,
      clipboardCopyCellDelimiter,
      onClipboardCopy,
      scrollToIndexesImpl,
      rootElementRef,
    ]
  );

  // Sync apiRef
  const apiRefInternal = useRef<GridApi>(apiObj);
  apiRefInternal.current = apiObj;
  if (apiRef) {
    apiRef.current = apiObj;
  }

  return {
    api: apiObj,
    allColumns,
    visibleColumns,
    hasCheckboxColumn,
    pagination,
    pipeline,
    loading: Boolean(props.loading || dsLoading),
    sortModel,
    setSortModel,
    filterModel,
    setFilterModel,
    paginationModel,
    setPaginationModel,
    rowSelectionModel,
    setRowSelectionModel,
    cellSelectionModel,
    setCellSelectionModel,
    columnVisibilityModel,
    setColumnVisibilityModel,
    pinnedColumns: effectivePinnedColumns,
    setPinnedColumns,
    pinColumn,
    density,
    setDensity,
    rowGroupingModel,
    setRowGroupingModel,
    aggregationModel,
    setAggregationModel,
    detailPanelExpandedRowIds,
    toggleDetailPanel,
    toggleRowExpansion,
    editingCell,
    setEditingCell,
    startCellEditMode,
    stopCellEditMode,
    setColumnWidth,
    moveColumn,
  };
}
