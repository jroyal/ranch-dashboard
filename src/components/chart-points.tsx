import type { ActiveDotProps, DotItemDotProps } from "recharts"
// Recharts omits the stroke for a lone reading between gaps.
export function isolatedPoint({ index, points, cx, cy, stroke }: DotItemDotProps) {
  if (cx == null || cy == null || points[index - 1]?.y != null || points[index + 1]?.y != null)
    return null
  return <rect x={cx - 3} y={cy - 3} width={6} height={6} fill={stroke} />
}

export function activePoint({ cx, cy, fill }: ActiveDotProps) {
  if (cx == null || cy == null) return null
  return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill={fill} />
}

export function squarePoint({ cx, cy, stroke }: DotItemDotProps) {
  if (cx == null || cy == null) return null
  return <rect x={cx - 2} y={cy - 2} width={4} height={4} fill={stroke} />
}
