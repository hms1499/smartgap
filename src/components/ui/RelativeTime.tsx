"use client";
import { useSyncExternalStore } from "react";

const TICK = 30_000;
const subscribe = (cb: () => void) => {
  const t = setInterval(cb, TICK);
  return () => clearInterval(t);
};
// Rounded to the tick so the snapshot stays stable between renders
const clientNow = () => Math.floor(Date.now() / TICK) * TICK;
const serverNow = () => null;

// Server-rendered as an absolute UTC time, refined to "N min ago" in the browser
export function RelativeTime({ iso }: { iso: string }) {
  const now = useSyncExternalStore(subscribe, clientNow, serverNow);
  const at = new Date(iso);
  if (now == null) return <time dateTime={iso}>{at.toISOString().slice(11, 16)} UTC</time>;
  const mins = Math.max(0, Math.round((now - at.getTime()) / 60_000));
  const stale = mins > 35;
  return (
    <time dateTime={iso} className={stale ? "text-short font-medium" : undefined}>
      {mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)} h ago`}
      {stale && ", data may be stale"}
    </time>
  );
}
