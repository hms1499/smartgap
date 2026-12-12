// Manual run: npm run snapshot [-- --assets]
import { db } from "../src/lib/db.ts";
import { syncAssets, takeSnapshot } from "../src/lib/snapshot.ts";

if (process.argv.includes("--assets")) console.log(await syncAssets());
console.dir(await takeSnapshot("manual"), { depth: 4 });
await db().end();
