export interface VirtualWindowInput {
  itemCount: number;
  scrollOffset: number;
  viewportSize: number;
  overscanPx?: number;
  getItemSize: (index: number) => number;
  disabled?: boolean;
}

export interface VirtualItem {
  index: number;
  start: number;
  size: number;
}

export interface VirtualWindowResult {
  items: VirtualItem[];
  totalSize: number;
  offsetBefore: number;
  offsetAfter: number;
}

/**
 * Computes the visible viewport window for variable-size items along an axis.
 */
export function computeVirtualWindow(
  input: VirtualWindowInput
): VirtualWindowResult {
  const {
    itemCount,
    scrollOffset,
    viewportSize,
    overscanPx = 150,
    getItemSize,
    disabled = false,
  } = input;

  if (itemCount === 0) {
    return { items: [], totalSize: 0, offsetBefore: 0, offsetAfter: 0 };
  }

  const offsets = new Float64Array(itemCount);
  const sizes = new Float64Array(itemCount);
  let totalSize = 0;

  for (let i = 0; i < itemCount; i++) {
    offsets[i] = totalSize;
    const s = Math.max(0, getItemSize(i));
    sizes[i] = s;
    totalSize += s;
  }

  if (disabled || viewportSize <= 0) {
    const items: VirtualItem[] = [];
    for (let i = 0; i < itemCount; i++) {
      items.push({ index: i, start: offsets[i], size: sizes[i] });
    }
    return { items, totalSize, offsetBefore: 0, offsetAfter: 0 };
  }

  const minOffset = Math.max(0, scrollOffset - overscanPx);
  const maxOffset = scrollOffset + viewportSize + overscanPx;

  // Binary search for first item whose end > minOffset
  let low = 0;
  let high = itemCount - 1;
  let startIndex = 0;

  while (low <= high) {
    const mid = (low + high) >>> 1;
    if (offsets[mid] + sizes[mid] > minOffset) {
      startIndex = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  const items: VirtualItem[] = [];
  let endIndex = startIndex;

  for (let i = startIndex; i < itemCount; i++) {
    if (offsets[i] > maxOffset && items.length > 0) break;
    items.push({ index: i, start: offsets[i], size: sizes[i] });
    endIndex = i;
  }

  const offsetBefore = items.length > 0 ? items[0].start : 0;
  const lastEnd =
    items.length > 0
      ? items[items.length - 1].start + items[items.length - 1].size
      : 0;
  const offsetAfter = Math.max(0, totalSize - lastEnd);

  // Keep endIndex used cleanly
  void endIndex;

  return {
    items,
    totalSize,
    offsetBefore,
    offsetAfter,
  };
}
