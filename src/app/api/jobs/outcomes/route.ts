import { handleSchedule } from "@vercel/schedules";
import { computeOutcomes } from "@/lib/outcomes.ts";

export const maxDuration = 120;

export const POST = handleSchedule(async (meta) => {
  console.log("outcomes", meta.executionId, JSON.stringify(await computeOutcomes()));
});
