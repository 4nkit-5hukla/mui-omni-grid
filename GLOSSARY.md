# Domain Glossary

Canonical domain terminology for `mui-omni-grid`.

- **Grid**: The complete interactive tabular workspace presenting rows, columns, headers, overlays, and navigation controls.
- **Row**: A single identifiable data record (`GridRowId`) rendered horizontally across columns, or a synthetic **Group Row** / **Pinned Row** derived from data.
- **Group Row**: A synthetic expandable row produced by **Row Grouping** or **Tree Data** that represents a hierarchy node and optionally carries aggregated values for its descendants.
- **Pinned Row**: A row anchored to the top or bottom edge of the viewport, exempt from vertical scrolling and pagination slicing.
- **Column**: A vertical field definition (`GridColDef`) governing cell value extraction, formatting, sorting, filtering, editing, alignment, and width.
- **Pinned Column**: A column anchored to the left or right edge of the viewport, exempt from horizontal scrolling.
- **Column Group**: A hierarchical header span grouping one or more leaf columns under a shared parent label.
- **Cell**: The intersection of a **Row** and a **Column**, which can be focused, selected as part of a **Cell Range**, or transitioned into **Edit Mode**.
- **Cell Range**: A rectangular selection of cells bounded by an anchor coordinate and an extent coordinate.
- **Detail Panel**: An expandable horizontal region rendered immediately beneath a **Row** to display nested or supplementary content (Master-Detail).
- **Data Pipeline**: The ordered transformation from raw input rows to visible rows: tree/grouping synthesis → aggregation → filtering → sorting → pinning → pagination.
- **Viewport Window**: The subset of rows and columns currently within the visible scroll bounds (plus overscan) rendered by **Virtualization**.
- **Aggregation**: A reduction function (`sum`, `avg`, `min`, `max`, `size`, or custom) applied to descendant rows of a **Group Row** or across all filtered rows in the footer.
- **Grid API**: The imperative handle (`apiRef`) exposing read/write operations on grid state, selection, editing, scrolling, and export.
- **Slot**: A replaceable presentation element (Toolbar, Footer, Pagination, LoadingOverlay, NoRowsOverlay, DetailPanel, etc.) customized via `slots` and `slotProps`.
