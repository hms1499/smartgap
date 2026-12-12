"use client";
import { ButtonLink } from "@/components/ui/ButtonLink.tsx";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="max-w-2xl">
      <h1 className="text-title font-semibold text-balance">This page could not load its data.</h1>
      <p className="mt-4 text-muted leading-relaxed">The database or Centaur did not answer in time. Data refreshes every 15 minutes, so trying again usually works.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={() => retry()} className="inline-flex h-9 items-center rounded-md bg-ink px-4 text-sm font-medium text-fog hover:bg-ink/85">Try again</button>
        <ButtonLink href="/" variant="secondary">Go to the board</ButtonLink>
      </div>
    </div>
  );
}
