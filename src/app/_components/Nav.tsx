import Link from "next/link";
import { CHANNEL_URL } from "./Footer.tsx";

/** Site navigation; `current` marks the active page for assistive tech. */
export function Nav({ current }: { current?: "board" | "track" }) {
  const item = "underline decoration-rule underline-offset-4 hover:decoration-ink";
  return (
    <nav aria-label="Site" className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <Link href="/" className="text-lg font-semibold" aria-current={current === "board" ? "page" : undefined}>smartgap</Link>
      <Link href="/track-record" className={`text-sm ${item}`} aria-current={current === "track" ? "page" : undefined}>Track record</Link>
      <a href={CHANNEL_URL} className={`text-sm ${item}`}>Telegram alerts</a>
    </nav>
  );
}
