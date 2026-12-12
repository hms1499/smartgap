// Manual run: npm run snapshot [-- --assets | --outcomes | --test-alert]
import { db } from "../src/lib/db.ts";
import { syncAssets, takeSnapshot } from "../src/lib/snapshot.ts";
import { computeOutcomes } from "../src/lib/outcomes.ts";
import { sendTestMessage } from "../src/lib/alerts.ts";

if (process.argv.includes("--test-alert")) {
  await sendTestMessage();
  console.log("test message sent");
} else if (process.argv.includes("--outcomes")) {
  console.log(await computeOutcomes());
} else {
  if (process.argv.includes("--assets")) console.log(await syncAssets());
  console.dir(await takeSnapshot("manual"), { depth: 4 });
}
await db().end();
