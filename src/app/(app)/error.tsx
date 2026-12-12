"use client";
import { ButtonLink, buttonClass } from "@/components/ui/ButtonLink.tsx";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="max-w-2xl">
      <h1 className="text-title">This page could not load its data.</h1>
      <p className="mt-4 text-muted leading-relaxed">The database or Centaur did not answer in time. Data refreshes every 15 minutes, so trying again usually works.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={() => retry()} className={buttonClass()}>Try again</button>
        <ButtonLink href="/board" variant="secondary">Go to the board</ButtonLink>
      </div>
    </div>
  );
}
