# ADR-0003: Zero-Dependency Virtualization and Export

## Status
Accepted

## Context
Relying on external table/virtualization or heavy spreadsheet libraries introduces bundle bloat, version conflicts, and licensing/peer-dependency friction for library consumers.

## Decision
Implement a pure TypeScript row/column viewport virtualizer and built-in CSV, OOXML `.xlsx` (uncompressed ZIP container with valid SpreadsheetML worksheets), and print exporters directly in `src/engine/`, keeping `dependencies` empty and only MUI + React in `peerDependencies`.

## Consequences
- Zero runtime dependencies; consumers install only `mui-omni-grid` alongside their existing React + MUI stack.
- Full control over variable-height rows (master-detail panels), pinned rows, and pinned columns during virtualization.
