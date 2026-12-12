// Manual run: npm run snapshot [-- --assets | --outcomes]
import { db } from "../src/lib/db.ts";
import { syncAssets, takeSnapshot } from "../src/lib/snapshot.ts";
import { computeOutcomes } from "../src/lib/outcomes.ts";

if (process.argv.includes("--outcomes")) {
  console.log(await computeOutcomes());
} else {
  if (process.argv.includes("--assets")) console.log(await syncAssets());
  console.dir(await takeSnapshot("manual"), { depth: 4 });
}
await db().end();
