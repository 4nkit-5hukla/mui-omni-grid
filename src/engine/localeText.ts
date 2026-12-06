export interface GridLocaleText {
  columnMenuLabel: string;
  columnMenuShowColumns: string;
  columnMenuManageColumns: string;
  columnMenuFilter: string;
  columnMenuHideColumn: string;
  columnMenuUnsort: string;
  columnMenuSortAsc: string;
  columnMenuSortDesc: string;
  pinToLeft: string;
  pinToRight: string;
  unpin: string;
  groupColumn: (name: string) => string;
  unGroupColumn: (name: string) => string;
  aggregationMenuItemHeader: string;
  aggregationFunctionLabelSum: string;
  aggregationFunctionLabelAvg: string;
}

export const DEFAULT_GRID_LOCALE_TEXT: GridLocaleText = {
  columnMenuLabel: "Menu",
  columnMenuShowColumns: "Show columns",
  columnMenuManageColumns: "Manage columns",
  columnMenuFilter: "Filter",
  columnMenuHideColumn: "Hide column",
  columnMenuUnsort: "Unsort",
  columnMenuSortAsc: "Sort by ASC",
  columnMenuSortDesc: "Sort by DESC",
  pinToLeft: "Pin to left",
  pinToRight: "Pin to right",
  unpin: "Unpin",
  groupColumn: (name: string) => `Group by ${name}`,
  unGroupColumn: (name: string) => `Stop grouping by ${name}`,
  aggregationMenuItemHeader: "Aggregation",
  aggregationFunctionLabelSum: "Sum",
  aggregationFunctionLabelAvg: "Avg",
};
