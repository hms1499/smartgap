import { handleSchedule } from "@vercel/schedules";
import { syncAssets } from "@/lib/snapshot.ts";

export const maxDuration = 120;

export const POST = handleSchedule(async (meta) => {
  console.log("assets", meta.executionId, JSON.stringify(await syncAssets()));
});
