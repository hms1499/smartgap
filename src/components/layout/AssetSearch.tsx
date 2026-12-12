"use client";
import { Command } from "cmdk";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Dir } from "@/lib/rules.ts";
import { signed } from "@/lib/format.ts";
import { assetPath } from "@/lib/site.ts";
import { SideMark } from "../ui/Value.tsx";

/** Plain matching: a symbol that starts with the query first, then any symbol or name that contains it. */
const rank = (_: string, query: string, [symbol, name]: string[] = []) => {
  const q = query.trim().toLowerCase(), s = symbol.toLowerCase();
  return s.startsWith(q) ? 1 : s.includes(q) || name.toLowerCase().includes(q) ? 0.5 : 0;
};
const noop = () => () => {};
const isMac = () => /Mac|iP(hone|ad)/.test(navigator.platform);

/** Jump to any tracked asset by symbol or name. Opens with ⌘K, Ctrl K or "/". */
export function AssetSearch({ assets }: { assets: { slug: string; symbol: string; name: string; gap: number | null; dir: Dir | null }[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const mac = useSyncExternalStore(noop, isMac, () => true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Find an asset" aria-haspopup="dialog"
        className="inline-flex h-10 items-center gap-2 rounded-md bg-paper px-3 text-sm text-muted transition-colors hover:text-ink">
        <Search className="size-4" strokeWidth={2} aria-hidden />
        <span className="hidden sm:inline">Find an asset</span>
        <kbd className="ml-auto hidden font-sans text-micro lg:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <Command.Dialog open={open} onOpenChange={setOpen} label="Find an asset" filter={rank} loop>
        <Command.Input placeholder="Symbol or name" />
        <Command.List>
          <Command.Empty>No tracked asset matches. An asset is tracked once five traders hold it.</Command.Empty>
          {assets.map((a) => (
            <Command.Item key={a.slug} value={a.slug} keywords={[a.symbol, a.name]} onSelect={() => { setOpen(false); router.push(assetPath(a.slug)); }}>
              <span className="w-20 shrink-0 font-semibold">{a.symbol}</span>
              <span className="truncate text-muted">{a.name}</span>
              <span className="ml-auto inline-flex items-center gap-1.5"><SideMark dir={a.dir} />{signed(a.gap)}</span>
            </Command.Item>
          ))}
        </Command.List>
      </Command.Dialog>
    </>
  );
}
