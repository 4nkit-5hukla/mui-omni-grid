# ADR-0002: MUI X-Compatible Public Interface

## Status
Accepted

## Context
Developers migrating from `@mui/x-data-grid`, `@mui/x-data-grid-pro`, or `@mui/x-data-grid-premium` expect familiar prop names (`rows`, `columns`, `GridColDef`, `apiRef`, `slots`, `slotProps`, `initialState`, controlled/uncontrolled models).

## Decision
Expose `OmniGrid` as the primary component alongside `DataGrid`, `DataGridPro`, and `DataGridPremium` aliases, all backed by the same unified engine and MUI X-compatible prop/type surface.

## Consequences
- Existing MUI X consumers can adopt `mui-omni-grid` with minimal code changes.
- All Pro and Premium features are available unconditionally without license-key checks or tier gating.
