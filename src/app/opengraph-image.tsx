import { ImageResponse } from "next/og";

export const alt = "ATA Trade Hub: connecting African businesses to global markets";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "radial-gradient(60% 60% at 15% 20%, #054A91 0%, #071931 60%, #040f20 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "#071931", border: "2px solid #76BAF9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800, color: "#76BAF9" }}>A</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 800 }}>ATA Trade Hub</div>
            <div style={{ fontSize: 18, color: "#9fb4cf", letterSpacing: 3 }}>AFRICA TRADE ACCELERATOR · ALA</div>
          </div>
        </div>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, maxWidth: 980 }}>Connecting African Businesses to Global Markets</div>
        <div style={{ display: "flex", gap: 16, fontSize: 24 }}>
          {["Verified suppliers", "ATA Academy", "Trade services", "Deal Room"].map((x) => (
            <div key={x} style={{ padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(118,186,249,0.35)" }}>{x}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
