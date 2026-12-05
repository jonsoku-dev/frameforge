export function summarizeClipRanges(ranges) {
  const shown = ranges.slice(0, 5).map(([from, to]) => from === to ? String(from) : `${from}-${to}`).join(', ');
  return ranges.length > 5 ? `${shown} (${ranges.length} ranges total)` : shown;
}
