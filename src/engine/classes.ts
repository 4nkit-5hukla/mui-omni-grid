export const OMNI_GRID_CLASS_PREFIX = "OM-NI";

export function getOmniGridUtilityClass(slot: string): string {
  return `${OMNI_GRID_CLASS_PREFIX}-${slot}`;
}

export interface OmniGridClasses {
  root: string;
  main: string;
  toolbarContainer: string;
  columnHeaders: string;
  columnGroupHeader: string;
  columnHeader: string;
  columnHeaderCheckbox: string;
  columnHeaderTitleContainer: string;
  columnHeaderTitle: string;
  columnHeaderSortable: string;
  columnHeaderSorted: string;
  columnHeaderPinnedLeft: string;
  columnHeaderPinnedRight: string;
  columnSeparator: string;
  menuIcon: string;
  headerFilterRow: string;
  virtualScroller: string;
  virtualScrollerContent: string;
  row: string;
  rowSelected: string;
  rowGroup: string;
  rowPinnedTop: string;
  rowPinnedBottom: string;
  cell: string;
  cellCheckbox: string;
  editInputCell: string;
  cellFocused: string;
  cellSelected: string;
  cellEditing: string;
  cellPinnedLeft: string;
  cellPinnedRight: string;
  checkboxInput: string;
  detailPanel: string;
  footerContainer: string;
  aggregationSummary: string;
  selectedRowCount: string;
  overlay: string;
}

export const omniGridClasses: OmniGridClasses = {
  root: getOmniGridUtilityClass("root"),
  main: getOmniGridUtilityClass("main"),
  toolbarContainer: getOmniGridUtilityClass("toolbarContainer"),
  columnHeaders: getOmniGridUtilityClass("columnHeaders"),
  columnGroupHeader: getOmniGridUtilityClass("columnGroupHeader"),
  columnHeader: getOmniGridUtilityClass("columnHeader"),
  columnHeaderCheckbox: getOmniGridUtilityClass("columnHeaderCheckbox"),
  columnHeaderTitleContainer: getOmniGridUtilityClass("columnHeaderTitleContainer"),
  columnHeaderTitle: getOmniGridUtilityClass("columnHeaderTitle"),
  columnHeaderSortable: getOmniGridUtilityClass("columnHeaderSortable"),
  columnHeaderSorted: getOmniGridUtilityClass("columnHeaderSorted"),
  columnHeaderPinnedLeft: getOmniGridUtilityClass("columnHeaderPinnedLeft"),
  columnHeaderPinnedRight: getOmniGridUtilityClass("columnHeaderPinnedRight"),
  columnSeparator: getOmniGridUtilityClass("columnSeparator"),
  menuIcon: getOmniGridUtilityClass("menuIcon"),
  headerFilterRow: getOmniGridUtilityClass("headerFilterRow"),
  virtualScroller: getOmniGridUtilityClass("virtualScroller"),
  virtualScrollerContent: getOmniGridUtilityClass("virtualScrollerContent"),
  row: getOmniGridUtilityClass("row"),
  rowSelected: getOmniGridUtilityClass("rowSelected"),
  rowGroup: getOmniGridUtilityClass("rowGroup"),
  rowPinnedTop: getOmniGridUtilityClass("rowPinnedTop"),
  rowPinnedBottom: getOmniGridUtilityClass("rowPinnedBottom"),
  cell: getOmniGridUtilityClass("cell"),
  cellCheckbox: getOmniGridUtilityClass("cellCheckbox"),
  editInputCell: getOmniGridUtilityClass("editInputCell"),
  cellFocused: getOmniGridUtilityClass("cellFocused"),
  cellSelected: getOmniGridUtilityClass("cellSelected"),
  cellEditing: getOmniGridUtilityClass("cellEditing"),
  cellPinnedLeft: getOmniGridUtilityClass("cellPinnedLeft"),
  cellPinnedRight: getOmniGridUtilityClass("cellPinnedRight"),
  checkboxInput: getOmniGridUtilityClass("checkboxInput"),
  detailPanel: getOmniGridUtilityClass("detailPanel"),
  footerContainer: getOmniGridUtilityClass("footerContainer"),
  aggregationSummary: getOmniGridUtilityClass("aggregationSummary"),
  selectedRowCount: getOmniGridUtilityClass("selectedRowCount"),
  overlay: getOmniGridUtilityClass("overlay"),
};

/** Alias for drop-in familiarity */
export const gridClasses = omniGridClasses;
export type GridClasses = OmniGridClasses;

export function joinGridClasses(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}
