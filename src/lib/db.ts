import postgres from "postgres";

let client: postgres.Sql | undefined;

// Lazy so `next build` does not need DATABASE_URL
export function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    client = postgres(url, { max: 5, idle_timeout: 20, onnotice: () => {} });
  }
  return client;
}
