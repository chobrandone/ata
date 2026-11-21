import { cn } from "@/lib/utils";

/**
 * Original, lightweight SVG illustrations for each commodity category.
 * Abstract shapes over a gradient: no stock photos, a few hundred bytes each.
 */
const palettes: Record<string, [string, string, string]> = {
  cocoa: ["#3b1f14", "#8a4b2a", "#E8A33D"],
  coffee: ["#1d130e", "#5b3a26", "#c99a6a"],
  grains: ["#6b4e12", "#d8a740", "#f7e3a3"],
  spices: ["#5a1410", "#c2412b", "#f2a65a"],
  fruits: ["#0f4d2c", "#249960", "#f5c04a"],
  oils: ["#3d3a08", "#b8a12a", "#f4e6a1"],
  timber: ["#2c1a0e", "#7a4a26", "#d9a877"],
  textiles: ["#071931", "#054A91", "#E8A33D"],
  other: ["#0B2546", "#2a6f8f", "#76BAF9"],
};

function Motif({ id, c }: { id: string; c: [string, string, string] }) {
  switch (id) {
    case "cocoa":
      return (
        <g>
          <ellipse cx="128" cy="78" rx="34" ry="52" transform="rotate(-24 128 78)" fill={c[1]} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${104 + i * 12} 40 Q ${116 + i * 12} 78 ${108 + i * 12} 118`} stroke={c[0]} strokeOpacity=".45" strokeWidth="3" fill="none" transform="rotate(-24 128 78)" />
          ))}
          <ellipse cx="62" cy="112" rx="16" ry="10" fill={c[2]} />
          <ellipse cx="88" cy="126" rx="14" ry="9" fill={c[2]} opacity=".85" />
        </g>
      );
    case "coffee":
      return (
        <g>
          {[[70, 70], [120, 90], [90, 120], [150, 60]].map(([x, y], i) => (
            <g key={i} transform={`rotate(${i * 35} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="22" ry="15" fill={c[2]} />
              <path d={`M${x - 18} ${y} Q ${x} ${y - 6} ${x + 18} ${y}`} stroke={c[0]} strokeWidth="3" fill="none" />
            </g>
          ))}
        </g>
      );
    case "grains":
      return (
        <g stroke={c[2]} strokeWidth="3" fill={c[2]}>
          {[60, 100, 140].map((x, i) => (
            <g key={i}>
              <line x1={x} y1="140" x2={x + 6} y2="40" />
              {[0, 1, 2, 3, 4].map((k) => (
                <ellipse key={k} cx={x + 2 + k * 1.2 + (k % 2 ? 9 : -9)} cy={58 + k * 15} rx="7" ry="4" transform={`rotate(${k % 2 ? 35 : -35} ${x + (k % 2 ? 9 : -9)} ${58 + k * 15})`} />
              ))}
            </g>
          ))}
        </g>
      );
    case "spices":
      return (
        <g>
          <circle cx="100" cy="90" r="46" fill={c[1]} />
          <circle cx="100" cy="90" r="30" fill={c[2]} opacity=".7" />
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={i} cx={100 + Math.cos(i) * 60} cy={90 + Math.sin(i) * 44} r="4" fill={c[2]} />
          ))}
        </g>
      );
    case "fruits":
      return (
        <g>
          <ellipse cx="96" cy="94" rx="40" ry="34" transform="rotate(-20 96 94)" fill={c[2]} />
          <path d="M96 60 q 20 -26 44 -14 q -20 12 -44 14z" fill={c[1]} />
          <circle cx="150" cy="118" r="18" fill={c[1]} opacity=".9" />
        </g>
      );
    case "oils":
      return (
        <g>
          <path d="M100 30 C 130 70 140 92 140 110 a40 40 0 0 1 -80 0 C 60 92 70 70 100 30z" fill={c[2]} opacity=".9" />
          <ellipse cx="86" cy="108" rx="10" ry="16" fill="#fff" opacity=".35" />
        </g>
      );
    case "timber":
      return (
        <g>
          {[30, 22, 14, 7].map((r, i) => (
            <circle key={i} cx="100" cy="90" r={r * 2} fill="none" stroke={i % 2 ? c[2] : c[1]} strokeWidth="6" />
          ))}
          <circle cx="100" cy="90" r="6" fill={c[2]} />
        </g>
      );
    case "textiles":
      return (
        <g>
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, k) => (
              <g key={`${r}-${k}`} transform={`translate(${30 + k * 36} ${24 + r * 36})`}>
                <circle r="12" fill="none" stroke={c[2]} strokeWidth="4" />
                <circle r="4" fill={(r + k) % 2 ? c[2] : "#76BAF9"} />
              </g>
            )),
          )}
        </g>
      );
    default:
      return (
        <g>
          <path d="M70 120 q -30 -70 30 -80 q 50 -6 50 46 q 0 40 -40 44 q -10 -24 -40 -10z" fill={c[2]} opacity=".9" />
          <circle cx="140" cy="60" r="12" fill="#E8A33D" />
        </g>
      );
  }
}

export function CategoryArt({ id, className, label }: { id: string; className?: string; label?: string }) {
  const c = palettes[id] ?? palettes.other;
  return (
    <svg viewBox="0 0 200 180" className={cn("h-full w-full", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`ca-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="1" stopColor={c[1]} />
        </linearGradient>
        <pattern id={`cad-${id}`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#fff" opacity=".12" />
        </pattern>
      </defs>
      <rect width="200" height="180" fill={`url(#ca-${id})`} />
      <rect width="200" height="180" fill={`url(#cad-${id})`} />
      <Motif id={id} c={c} />
    </svg>
  );
}
