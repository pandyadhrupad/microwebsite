import { DoodleDataSchema } from "@/widgets/guestbook/schema";

interface SafeDoodleSvgProps {
  doodle: unknown;
  className?: string;
}

/**
 * Safely renders validated numeric doodle stroke JSON as SVG polylines.
 * Never parses or injects raw SVG/HTML strings.
 */
export function SafeDoodleSvg({ doodle, className }: SafeDoodleSvgProps) {
  const parsed = DoodleDataSchema.safeParse(doodle);
  if (!parsed.success) {
    return null;
  }

  const { width, height, strokes } = parsed.data;

  return (
    <svg
      role="img"
      aria-label="Visitor doodle"
      viewBox={`0 0 ${width} ${height}`}
      className={
        className ??
        "h-24 w-full rounded-xl border border-stone-200 bg-[#FFFDF8]"
      }
    >
      <rect width={width} height={height} fill="#FFFDF8" rx="10" />
      {strokes.map((stroke, strokeIndex) => {
        const pointsAttr = stroke.points
          .map((pt) => `${Math.round(pt.x * 10) / 10},${Math.round(pt.y * 10) / 10}`)
          .join(" ");
        return (
          <polyline
            key={strokeIndex}
            fill="none"
            stroke={stroke.color}
            strokeWidth={stroke.size}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pointsAttr}
          />
        );
      })}
    </svg>
  );
}
