import type { GridRowId, GridRowSelectionModel } from "./types";

export type GridRowSelectionModelInput = GridRowSelectionModel | GridRowId[];

export const EMPTY_ROW_SELECTION_MODEL: GridRowSelectionModel = {
  type: "include",
  ids: new Set<GridRowId>(),
};

export function isObjectSelectionModel(
  model: GridRowSelectionModelInput | undefined
): model is GridRowSelectionModel {
  return Boolean(
    model &&
      !Array.isArray(model) &&
      typeof model === "object" &&
      (model.type === "include" || model.type === "exclude") &&
      model.ids instanceof Set
  );
}

export function isRowSelectedInModel(
  model: GridRowSelectionModelInput | undefined,
  id: GridRowId
): boolean {
  if (!model) return false;
  if (Array.isArray(model)) {
    return model.includes(id);
  }
  return model.type === "exclude" ? !model.ids.has(id) : model.ids.has(id);
}

export function getSelectedRowCountFromModel(
  model: GridRowSelectionModelInput | undefined,
  totalRowCount?: number
): number {
  if (!model) return 0;
  if (Array.isArray(model)) return model.length;
  if (model.type === "include") return model.ids.size;
  return Math.max(0, (totalRowCount ?? 0) - model.ids.size);
}

export function getSelectedIdsFromModel(
  model: GridRowSelectionModelInput | undefined,
  candidateIds: readonly GridRowId[]
): GridRowId[] {
  if (!model) return [];
  if (Array.isArray(model)) return [...model];
  if (model.type === "include") return Array.from(model.ids);
  return candidateIds.filter((id) => !model.ids.has(id));
}

export function toggleRowInSelectionModel(
  model: GridRowSelectionModelInput,
  id: GridRowId,
  checked: boolean,
  disableMultipleRowSelection = false
): GridRowSelectionModelInput {
  if (Array.isArray(model)) {
    if (disableMultipleRowSelection) {
      return checked ? [id] : [];
    }
    if (checked) {
      return model.includes(id) ? model : [...model, id];
    }
    return model.filter((x) => x !== id);
  }

  if (disableMultipleRowSelection) {
    return {
      type: "include",
      ids: checked ? new Set([id]) : new Set(),
    };
  }

  const nextIds = new Set(model.ids);
  if (model.type === "include") {
    if (checked) nextIds.add(id);
    else nextIds.delete(id);
    return { type: "include", ids: nextIds };
  }

  // "exclude" model: exclusion set shrinks when checked, grows when unchecked
  if (checked) nextIds.delete(id);
  else nextIds.add(id);
  return { type: "exclude", ids: nextIds };
}

export function toggleSelectAllInSelectionModel(
  model: GridRowSelectionModelInput,
  visibleRowIds: readonly GridRowId[],
  checked: boolean,
  options: {
    paginationMode?: "client" | "server";
    disableMultipleRowSelection?: boolean;
  } = {}
): GridRowSelectionModelInput {
  if (options.disableMultipleRowSelection) return model;

  if (Array.isArray(model)) {
    if (checked) {
      return Array.from(new Set([...model, ...visibleRowIds]));
    }
    const removeSet = new Set(visibleRowIds);
    return model.filter((id) => !removeSet.has(id));
  }

  // In server pagination mode, "select all" selects/deselects only current page's rows
  // (never emitting an "exclude" set that would implicitly span unfetched pages).
  if (options.paginationMode === "server" || model.type === "include") {
    const nextIds =
      model.type === "include"
        ? new Set(model.ids)
        : new Set(visibleRowIds.filter((id) => !model.ids.has(id)));
    if (checked) {
      for (const id of visibleRowIds) nextIds.add(id);
    } else {
      for (const id of visibleRowIds) nextIds.delete(id);
    }
    return { type: "include", ids: nextIds };
  }

  // Unchecking while in "exclude" mode clears selection
  if (!checked) {
    return { type: "include", ids: new Set() };
  }
  return { type: "exclude", ids: new Set() };
}
