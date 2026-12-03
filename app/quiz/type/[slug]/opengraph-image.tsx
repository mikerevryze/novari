import { ImageResponse } from "next/og";
import { ALL_TYPES, typeFromSlug } from "@/lib/quiz/type";

export const alt = "A Novari type card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return ALL_TYPES.map((t) => ({ slug: t.slug }));
}

/** The preview image when a type link is shared in a text or social post. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const t = typeFromSlug((await params).slug) ?? ALL_TYPES[0];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#14173a", color: "#ffffff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28, letterSpacing: 6, color: "#ffb23e" }}>
          <span>NOVARI TYPE</span>
          <span style={{ color: "#ffffff", letterSpacing: 0, fontSize: 36, fontWeight: 700 }}>novari</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 110, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, display: "flex" }}>
            {t.title.replace(/^The /, "")}
            <span style={{ color: "#ffb23e" }}>.</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 36, color: "rgba(255,255,255,0.85)" }}>{t.lines[1]}</div>
        </div>
        <div style={{ fontSize: 32, color: "#ffb23e" }}>What&apos;s yours? Take the 2-minute quiz.</div>
      </div>
    ),
    size,
  );
}
