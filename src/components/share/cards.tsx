// Link-preview images (1200x630), drawn by next/og. It reads inline styles only, so the tokens of globals.css are repeated here.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import type { AssetPage } from "@/lib/asset.ts";
import type { BoardRow } from "@/lib/board.ts";
import { holders } from "@/lib/boardView.ts";
import { pct, utc } from "@/lib/format.ts";
import { AGREE, depth, groupMarks, mapDomain, type Depth } from "@/lib/map.ts";
import { GAP_CLOSE, GAP_OPEN } from "@/lib/rules.ts";
import { describeGap } from "@/lib/signal.ts";
import { SITE_NAME, SITE_URL } from "@/lib/site.ts";

export const size = { width: 1200, height: 630 };
const C = { land: "#f2d27a", sand: "#f7e5ae", shoal: "#cfe8f0", shelf: "#93c9db", deep: "#56a5c4", contour: "#1f6f96", paper: "#ffffff", ink: "#12324a", signal: "#b0157e" };
const WATER: Record<Depth, string> = { land: C.sand, shoal: C.shoal, shelf: C.shelf, deep: C.deep };
const PAD = 72, HOST = new URL(SITE_URL).host;

const font = (file: string) => readFile(join(process.cwd(), "assets", file));

async function image(children: ReactNode, background: string) {
  const [bold, medium] = await Promise.all([font("MonaSans-Bold.ttf"), font("MonaSans-Medium.ttf")]);
  return new ImageResponse(
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background, color: C.ink, fontFamily: "Mona Sans", fontWeight: 500 }}>{children}</div>,
    {
      ...size,
      fonts: [{ name: "Mona Sans", data: bold, weight: 700 }, { name: "Mona Sans", data: medium, weight: 500 }],
      headers: { "cache-control": "public, max-age=900" }, // the default is a year, and these numbers change every 15 minutes
    },
  );
}

const Mark = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 38, fontWeight: 700, letterSpacing: -1 }}>
    <svg width="46" height="46" viewBox="0 0 32 32">
      <clipPath id="c"><rect width="32" height="32" rx="7" /></clipPath>
      <g clipPath="url(#c)"><rect width="32" height="32" fill={C.contour} /><path d="M-2 22 22-2H36L-2 36z" fill={C.sand} /><circle cx="23" cy="23" r="4.75" fill={C.paper} /></g>
    </svg>
    {SITE_NAME}
  </div>
);

/** One asset: its gap as a sentence and on the scale. The background is the depth step of the gap. */
export function assetCard(a: AssetPage) {
  const l = a.latest, W = size.width - 2 * PAD, R = 18; // dot radius: the scale stops short of the track's ends by as much
  const x = (v: number) => R + ((v + 100) / 200) * (W - 2 * R);
  const smart = l?.smartNet, rest = l?.restNet;
  const both = smart != null && rest != null;
  // Labels lean inwards as they near an end, so they never leave the card
  const label = (name: string, v: number, top: number) => {
    const right = v > 0;
    return (
      <div style={{ display: "flex", position: "absolute", top, gap: 10, fontSize: 30, ...(right ? { right: Math.max(0, W - x(v) - R) } : { left: Math.max(0, x(v) - R) }) }}>
        <span style={{ fontWeight: 700 }}>{name}</span><span>{pct(v)}</span>
      </div>
    );
  };
  return image(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", padding: PAD }}>
      <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.8, textWrap: "balance" }}>
        {l?.gap != null ? describeGap(a.symbol, l.gap, l.restNet) : `${a.symbol}: top traders vs everyone else`}
      </div>
      {both && (
        <div style={{ display: "flex", position: "relative", width: W, height: 148 }}>
          {label("Top traders", smart, 0)}
          <div style={{ display: "flex", position: "absolute", top: 48, left: 0, width: W, height: 52, background: C.paper, borderRadius: 6 }} />
          <div style={{ display: "flex", position: "absolute", top: 48, left: x(Math.min(smart, rest)), width: Math.abs(x(smart) - x(rest)), height: 52, background: C.contour }} />
          <div style={{ display: "flex", position: "absolute", top: 48, left: W / 2 - 1, width: 2, height: 52, background: C.ink }} />
          <div style={{ display: "flex", position: "absolute", top: 56, left: x(rest) - R, width: 2 * R, height: 2 * R, borderRadius: R, background: C.paper, border: `6px solid ${C.ink}` }} />
          <div style={{ display: "flex", position: "absolute", top: 56, left: x(smart) - R, width: 2 * R, height: 2 * R, borderRadius: R, background: C.ink }} />
          {label("Everyone else", rest, 110)}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
        <Mark />
        {l ? `${holders(l)} traders, ${utc(l.takenAt)}` : HOST}
      </div>
    </div>,
    WATER[depth(l?.gap ?? null) ?? "land"],
  );
}

/** The site: the headline over the live depth map, with no labels to misread at thumbnail size. */
export function siteCard(rows: BoardRow[]) {
  const W = size.width, H = 300, plotted = rows.filter((r) => r.confidence !== "low");
  const [lo, hi] = mapDomain(plotted.flatMap((r) => (r.smartNet == null || r.restNet == null ? [] : [r.smartNet, r.restNet])));
  const x = (v: number) => ((v - lo) / (hi - lo)) * W, y = (v: number) => (1 - (v - lo) / (hi - lo)) * H;
  const band = (g: number) => `M${x(lo)} ${y(lo - g)}L${x(hi)} ${y(hi - g)}L${x(hi)} ${y(hi + g)}L${x(lo)} ${y(lo + g)}Z`;
  return image(
    <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: size.height - H, padding: `44px ${PAD}px 36px` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}><Mark />{HOST}</div>
        <div style={{ display: "flex", fontSize: 80, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}>See where top traders break from the crowd</div>
      </div>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect width={W} height={H} fill={C.deep} />
        <path d={band(GAP_OPEN)} fill={C.shelf} /><path d={band(GAP_CLOSE)} fill={C.shoal} /><path d={band(AGREE)} fill={C.sand} />
        {groupMarks(plotted).map((m) => (m.rows.some((r) => r.openEvent)
          ? <g key={m.key}><circle cx={x(m.x)} cy={y(m.y)} r={16} fill={C.paper} stroke={C.signal} strokeWidth={5} /><circle cx={x(m.x)} cy={y(m.y)} r={6} fill={C.ink} /></g>
          : <circle key={m.key} cx={x(m.x)} cy={y(m.y)} r={8} fill={C.ink} />))}
      </svg>
    </div>,
    C.land,
  );
}
