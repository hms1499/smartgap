"use client";
import { useEffect, useState } from "react";

// Server-rendered as an absolute UTC time, refined to "N min ago" in the browser
export function RelativeTime({ iso }: { iso: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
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
