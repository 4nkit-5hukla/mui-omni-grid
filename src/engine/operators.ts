import type {
  GridAggregationFunction,
  GridColDef,
  GridColType,
  GridFilterItem,
  GridFilterOperator,
  GridValidRowModel,
} from "./types";

const isEmpty = (v: unknown): boolean =>
  v === null || v === undefined || v === "";

const toComparableDate = (v: unknown): number => {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") {
    const parsed = Date.parse(v);
    return Number.isNaN(parsed) ? NaN : parsed;
  }
  return NaN;
};

export const STRING_FILTER_OPERATORS: GridFilterOperator[] = [
  {
    label: "contains",
    value: "contains",
    getApplyFilterFn: (item: GridFilterItem) => {
      if (isEmpty(item.value)) return null;
      const needle = String(item.value).toLowerCase();
      return (value) =>
        !isEmpty(value) && String(value).toLowerCase().includes(needle);
    },
  },
  {
    label: "equals",
    value: "equals",
    getApplyFilterFn: (item: GridFilterItem) => {
      if (isEmpty(item.value)) return null;
      const needle = String(item.value).toLowerCase();
      return (value) => !isEmpty(value) && String(value).toLowerCase() === needle;
    },
  },
  {
    label: "starts with",
    value: "startsWith",
    getApplyFilterFn: (item: GridFilterItem) => {
      if (isEmpty(item.value)) return null;
      const needle = String(item.value).toLowerCase();
      return (value) =>
        !isEmpty(value) && String(value).toLowerCase().startsWith(needle);
    },
  },
  {
    label: "ends with",
    value: "endsWith",
    getApplyFilterFn: (item: GridFilterItem) => {
      if (isEmpty(item.value)) return null;
      const needle = String(item.value).toLowerCase();
      return (value) =>
        !isEmpty(value) && String(value).toLowerCase().endsWith(needle);
    },
  },
  {
    label: "is empty",
    value: "isEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => isEmpty(value),
  },
  {
    label: "is not empty",
    value: "isNotEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => !isEmpty(value),
  },
  {
    label: "is any of",
    value: "isAnyOf",
    getApplyFilterFn: (item: GridFilterItem) => {
      const list = Array.isArray(item.value)
        ? item.value
        : String(item.value ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
      if (list.length === 0) return null;
      const set = new Set(list.map((v) => String(v).toLowerCase()));
      return (value) => !isEmpty(value) && set.has(String(value).toLowerCase());
    },
  },
];

const numericOp = (
  label: string,
  value: string,
  pred: (a: number, b: number) => boolean
): GridFilterOperator => ({
  label,
  value,
  getApplyFilterFn: (item) => {
    if (isEmpty(item.value)) return null;
    const target = Number(item.value);
    if (Number.isNaN(target)) return null;
    return (cellValue) => {
      if (isEmpty(cellValue)) return false;
      const num = Number(cellValue);
      return !Number.isNaN(num) && pred(num, target);
    };
  },
});

export const NUMBER_FILTER_OPERATORS: GridFilterOperator[] = [
  numericOp("=", "=", (a, b) => a === b),
  numericOp("!=", "!=", (a, b) => a !== b),
  numericOp(">", ">", (a, b) => a > b),
  numericOp(">=", ">=", (a, b) => a >= b),
  numericOp("<", "<", (a, b) => a < b),
  numericOp("<=", "<=", (a, b) => a <= b),
  {
    label: "is empty",
    value: "isEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => isEmpty(value),
  },
  {
    label: "is not empty",
    value: "isNotEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => !isEmpty(value),
  },
];

const dateOp = (
  label: string,
  value: string,
  pred: (a: number, b: number) => boolean
): GridFilterOperator => ({
  label,
  value,
  getApplyFilterFn: (item) => {
    if (isEmpty(item.value)) return null;
    const target = toComparableDate(item.value);
    if (Number.isNaN(target)) return null;
    return (cellValue) => {
      const num = toComparableDate(cellValue);
      return !Number.isNaN(num) && pred(num, target);
    };
  },
});

export const DATE_FILTER_OPERATORS: GridFilterOperator[] = [
  dateOp("is", "is", (a, b) => a === b),
  dateOp("is not", "not", (a, b) => a !== b),
  dateOp("is after", "after", (a, b) => a > b),
  dateOp("is on or after", "onOrAfter", (a, b) => a >= b),
  dateOp("is before", "before", (a, b) => a < b),
  dateOp("is on or before", "onOrBefore", (a, b) => a <= b),
  {
    label: "is empty",
    value: "isEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => isEmpty(value),
  },
  {
    label: "is not empty",
    value: "isNotEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (value) => !isEmpty(value),
  },
];

export const BOOLEAN_FILTER_OPERATORS: GridFilterOperator[] = [
  {
    label: "is",
    value: "is",
    getApplyFilterFn: (item) => {
      if (isEmpty(item.value)) return null;
      const target =
        typeof item.value === "boolean"
          ? item.value
          : String(item.value).toLowerCase() === "true";
      return (value) => Boolean(value) === target;
    },
  },
];

export const SINGLE_SELECT_FILTER_OPERATORS: GridFilterOperator[] = [
  {
    label: "is",
    value: "is",
    getApplyFilterFn: (item) => {
      if (isEmpty(item.value)) return null;
      return (value) => String(value) === String(item.value);
    },
  },
  {
    label: "is not",
    value: "not",
    getApplyFilterFn: (item) => {
      if (isEmpty(item.value)) return null;
      return (value) => String(value) !== String(item.value);
    },
  },
  {
    label: "is any of",
    value: "isAnyOf",
    getApplyFilterFn: (item) => {
      const list = Array.isArray(item.value) ? item.value : [item.value];
      const cleaned = list.filter((v) => !isEmpty(v)).map(String);
      if (cleaned.length === 0) return null;
      const set = new Set(cleaned);
      return (value) => !isEmpty(value) && set.has(String(value));
    },
  },
];

const OPERATORS_BY_TYPE: Record<GridColType, GridFilterOperator[]> = {
  string: STRING_FILTER_OPERATORS,
  number: NUMBER_FILTER_OPERATORS,
  date: DATE_FILTER_OPERATORS,
  dateTime: DATE_FILTER_OPERATORS,
  boolean: BOOLEAN_FILTER_OPERATORS,
  singleSelect: SINGLE_SELECT_FILTER_OPERATORS,
  actions: [],
  custom: STRING_FILTER_OPERATORS,
};

export function getFilterOperatorsForColumn<
  R extends GridValidRowModel = GridValidRowModel,
>(column: GridColDef<R>): GridFilterOperator<R>[] {
  if (column.filterOperators && column.filterOperators.length > 0) {
    return column.filterOperators;
  }
  return (OPERATORS_BY_TYPE[column.type ?? "string"] ??
    STRING_FILTER_OPERATORS) as unknown as GridFilterOperator<R>[];
}

export const BUILTIN_AGGREGATION_FUNCTIONS: Record<
  string,
  GridAggregationFunction
> = {
  sum: {
    label: "Sum",
    apply: ({ values }) => {
      let total = 0;
      let hasNumber = false;
      for (const v of values) {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isNaN(n) && v !== null && v !== undefined && v !== "") {
          total += n;
          hasNumber = true;
        }
      }
      return hasNumber ? total : null;
    },
  },
  avg: {
    label: "Avg",
    apply: ({ values }) => {
      let total = 0;
      let count = 0;
      for (const v of values) {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isNaN(n) && v !== null && v !== undefined && v !== "") {
          total += n;
          count += 1;
        }
      }
      return count > 0 ? total / count : null;
    },
    valueFormatter: (v) =>
      typeof v === "number" ? Number(v.toFixed(2)).toLocaleString() : "",
  },
  min: {
    label: "Min",
    apply: ({ values }) => {
      let minVal: number | null = null;
      for (const v of values) {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isNaN(n) && v !== null && v !== undefined && v !== "") {
          minVal = minVal === null ? n : Math.min(minVal, n);
        }
      }
      return minVal;
    },
  },
  max: {
    label: "Max",
    apply: ({ values }) => {
      let maxVal: number | null = null;
      for (const v of values) {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isNaN(n) && v !== null && v !== undefined && v !== "") {
          maxVal = maxVal === null ? n : Math.max(maxVal, n);
        }
      }
      return maxVal;
    },
  },
  size: {
    label: "Count",
    apply: ({ values }) =>
      values.filter((v) => v !== null && v !== undefined && v !== "").length,
  },
};
