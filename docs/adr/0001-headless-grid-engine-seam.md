# ADR-0001: Headless Grid Engine Seam

## Status
Accepted

## Context
A full-featured data grid combining Community, Pro, and Premium capabilities has complex stateful logic (data pipeline, virtualization, tree expansion, row grouping, aggregation, cell range selection, clipboard, and export). Coupling this logic directly to React components or MUI DOM nodes makes it hard to test and hard to reason about.

## Decision
Place the primary architectural seam between a pure TypeScript **Grid Engine** (`src/engine/`) and the **MUI Presentation Layer** (`src/components/`). The engine exposes a small, deterministic interface (`computeGridRows`, `computeVirtualWindow`, `exportToCsv`, `exportToExcel`, `copySelectionToClipboard`, `useGridEngine`) with zero UI dependencies.

## Consequences
- All pipeline, virtualization, aggregation, and export logic is unit-tested directly in pure TypeScript without mounting DOM trees.
- The MUI presentation layer remains thin and focused on rendering, accessibility, keyboard navigation, and theme integration.
