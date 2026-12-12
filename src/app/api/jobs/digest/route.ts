import { handleSchedule } from "@vercel/schedules";
import { sendDigest } from "@/lib/alerts.ts";

export const maxDuration = 120;

export const POST = handleSchedule(async (meta) => {
  console.log("digest", meta.executionId, JSON.stringify(await sendDigest()));
});
