import { handleSchedule } from "@vercel/schedules";
import { takeSnapshot } from "@/lib/snapshot.ts";

export const maxDuration = 120;

// Private: only Vercel Schedules can invoke this (vercel.json schedule/v1beta trigger)
export const POST = handleSchedule(async (meta) => {
  const r = await takeSnapshot("schedule");
  console.log("snapshot", meta.executionId, JSON.stringify(r.skipped ? r : { ...r, actions: r.actions.length }));
});
