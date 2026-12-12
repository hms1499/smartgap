import { readFileSync } from "node:fs";
import { db } from "../src/lib/db.ts";

await db().unsafe(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
console.log("schema applied");
await db().end();
