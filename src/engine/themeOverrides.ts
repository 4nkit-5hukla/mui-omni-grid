import type { Theme } from "@mui/material/styles";
import type { GridValidRowModel, OmniGridProps } from "./types";

export const OMNI_GRID_STYLE_OVERRIDE_SLOTS = [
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
  "overlay",
  "selectedRowCount",
] as const;

export type OmniGridStyleOverrideSlot =
  (typeof OMNI_GRID_STYLE_OVERRIDE_SLOTS)[number];

export type GridSlotStyleEntry = Record<string, any>;

export type OmniGridSlotStyles = Partial<
  Record<OmniGridStyleOverrideSlot, GridSlotStyleEntry[]>
>;

/**
 * Merges theme `defaultProps` (`MuiDataGrid` first, then `MuiOmniGrid` on top)
 * with explicit component `inProps`.
 */
export function mergeGridThemeProps<
  R extends GridValidRowModel = GridValidRowModel,
>(inProps: OmniGridProps<R>, theme: Theme): OmniGridProps<R> {
  const components = theme.components as Record<string, any> | undefined;
  const dataGridDefaults = components?.MuiDataGrid?.defaultProps as
    | Partial<OmniGridProps<R>>
    | undefined;
  const omniGridDefaults = components?.MuiOmniGrid?.defaultProps as
    | Partial<OmniGridProps<R>>
    | undefined;

  if (!dataGridDefaults && !omniGridDefaults) return inProps;

  const merged: Record<string, any> = {};
  for (const source of [dataGridDefaults, omniGridDefaults, inProps]) {
    if (!source) continue;
    for (const [key, val] of Object.entries(source)) {
      if (val === undefined) continue;
      if (
        (key === "classes" ||
          key === "slots" ||
          key === "slotProps" ||
          key === "localeText") &&
        typeof val === "object" &&
        val !== null &&
        typeof merged[key] === "object" &&
        merged[key] !== null
      ) {
        merged[key] = { ...merged[key], ...val };
      } else {
        merged[key] = val;
      }
    }
  }
  return merged as OmniGridProps<R>;
}

function resolveOverrideEntry(
  override: unknown,
  theme: Theme,
  ownerState: OmniGridProps<any>
): GridSlotStyleEntry | undefined {
  if (!override) return undefined;
  const resolved =
    typeof override === "function"
      ? (override as (params: { theme: Theme; ownerState: any }) => unknown)({
          theme,
          ownerState,
        })
      : override;
  return resolved && typeof resolved === "object"
    ? (resolved as GridSlotStyleEntry)
    : undefined;
}

/**
 * Resolves theme `styleOverrides` (`MuiDataGrid` first, then `MuiOmniGrid` on top)
 * for every supported DataGrid/OmniGrid slot.
 */
export function resolveGridStyleOverrides(
  theme: Theme,
  ownerState: OmniGridProps<any>
): OmniGridSlotStyles {
  const components = theme.components as Record<string, any> | undefined;
  const dgOverrides = components?.MuiDataGrid?.styleOverrides as
    | Record<string, unknown>
    | undefined;
  const ogOverrides = components?.MuiOmniGrid?.styleOverrides as
    | Record<string, unknown>
    | undefined;

  if (!dgOverrides && !ogOverrides) return {};

  const result: OmniGridSlotStyles = {};
  for (const slot of OMNI_GRID_STYLE_OVERRIDE_SLOTS) {
    const entries: GridSlotStyleEntry[] = [];
    const dgEntry = resolveOverrideEntry(dgOverrides?.[slot], theme, ownerState);
    if (dgEntry) entries.push(dgEntry);
    const ogEntry = resolveOverrideEntry(ogOverrides?.[slot], theme, ownerState);
    if (ogEntry) entries.push(ogEntry);
    if (entries.length > 0) {
      result[slot] = entries;
    }
  }
  return result;
}
