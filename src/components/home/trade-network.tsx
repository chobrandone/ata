import * as React from "react";
import { getTranslations } from "next-intl/server";

/**
 * Cover animation: African products flow along dotted routes into the ATA hub and on to
 * world markets. SVG + CSS only (no client JavaScript), so it runs on phones too.
 * Under reduced motion the network is shown still, without the travelling dots.
 */
const HUB = { x: 220, y: 190 };
const ROWS = [62, 190, 318];
const LEFT_X = 62;
const RIGHT_X = 378;

const IN = ["M92 62C150 62 158 118 183 157", "M92 190H172", "M92 318C150 318 158 262 183 223"];
const OUT = ["M257 157C282 118 290 62 348 62", "M268 190H348", "M257 223C282 262 290 318 348 318"];

/** Simplified flags, 30 × 20. */
const FLAGS: Record<string, React.ReactNode> = {
  CM: <><path fill="#007a5e" d="M0 0h10v20H0z" /><path fill="#ce1126" d="M10 0h10v20H10z" /><path fill="#fcd116" d="M20 0h10v20H20z" /><path fill="#fcd116" d="m15 6.4 1 2.9h3l-2.4 1.8.9 2.9-2.5-1.8-2.5 1.8.9-2.9L11 9.3h3z" /></>,
  CI: <><path fill="#f77f00" d="M0 0h10v20H0z" /><path fill="#fff" d="M10 0h10v20H10z" /><path fill="#009e60" d="M20 0h10v20H20z" /></>,
  NG: <><path fill="#008751" d="M0 0h30v20H0z" /><path fill="#fff" d="M10 0h10v20H10z" /></>,
  US: <><path fill="#fff" d="M0 0h30v20H0z" /><path stroke="#b22234" strokeWidth="1.54" d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30" /><path fill="#3c3b6e" d="M0 0h13v10.8H0z" /></>,
  NL: <><path fill="#fff" d="M0 0h30v20H0z" /><path fill="#ae1c28" d="M0 0h30v6.7H0z" /><path fill="#21468b" d="M0 13.3h30V20H0z" /></>,
  AE: <><path fill="#fff" d="M0 0h30v20H0z" /><path fill="#00732f" d="M0 0h30v6.7H0z" /><path fill="#000" d="M0 13.3h30V20H0z" /><path fill="#f00" d="M0 0h8v20H0z" /></>,
};

function Node({ x, y, flag, name, place, delay }: { x: number; y: number; flag: string; name: string; place: string; delay: number }) {
  return (
    <g className="net-node" style={{ animationDelay: `${delay}s` }}>
      <circle cx={x} cy={y} r="27" fill="#fff" fillOpacity=".1" stroke="#fff" strokeOpacity=".4" />
      <svg x={x - 15} y={y - 10} width="30" height="20" viewBox="0 0 30 20">{FLAGS[flag]}</svg>
      <text x={x} y={y + 45} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">{name}</text>
      <text x={x} y={y + 61} textAnchor="middle" fill="#fff" fillOpacity=".72" fontSize="13">{place}</text>
    </g>
  );
}

export async function TradeNetwork({ className }: { className?: string }) {
  const t = await getTranslations("hero");
  const origins = t.raw("network.origins") as [string, string][];
  const markets = t.raw("network.markets") as [string, string][];
  return (
    <svg viewBox="0 0 440 400" role="img" aria-label={t("network.label")} className={className}>
      <g fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 8">
        {[...IN, ...OUT].map((d) => <path key={d} d={d} className="net-route" />)}
      </g>

      {ROWS.map((y, i) => <Node key={`o${y}`} x={LEFT_X} y={y} flag={["CM", "CI", "NG"][i]} name={origins[i][0]} place={origins[i][1]} delay={0.15 + i * 0.12} />)}
      {ROWS.map((y, i) => <Node key={`m${y}`} x={RIGHT_X} y={y} flag={["US", "NL", "AE"][i]} name={markets[i][0]} place={markets[i][1]} delay={0.75 + i * 0.12} />)}

      {/* Goods: into the hub, then out to a market half a cycle later */}
      <g data-testid="network-dots">
        {[...IN, ...OUT].map((d, i) => {
          const row = i % 3;
          const dur = 3 + row * 0.5;
          return (
            <circle key={d} r="4.5" fill="#E8A33D" className="net-dot"
              style={{ offsetPath: `path("${d}")`, animationDuration: `${dur}s`, animationDelay: `${1 + row * 0.7 + (i > 2 ? dur / 2 : 0)}s` }} />
          );
        })}
      </g>

      {/* Hub: the ATA mark */}
      <circle cx={HUB.x} cy={HUB.y} r="50" fill="none" stroke="#76BAF9" className="net-ripple" />
      <g className="net-pulse">
        <circle cx={HUB.x} cy={HUB.y} r="52" fill="none" stroke="#fff" strokeOpacity=".25" />
        <circle cx={HUB.x} cy={HUB.y} r="43" fill="#fff" />
        <g transform={`translate(${HUB.x - 23} ${HUB.y - 32}) scale(1.15)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 31 20 9l11 22" stroke="#054A91" strokeWidth="3.6" />
          <path d="M13.5 23.5c4.500-3.500 8.500-3.500 13 0" stroke="#E8A33D" strokeWidth="2.800" />
          <circle cx="20" cy="9" r="2.700" fill="#249960" />
        </g>
        <text x={HUB.x} y={HUB.y + 24} textAnchor="middle" fill="#071931" fontSize="13" fontWeight="800">ATA</text>
      </g>
    </svg>
  );
}
