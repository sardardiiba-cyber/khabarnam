import fs from "node:fs";
import path from "node:path";

const base = (process.env.FEED_BASE_URL || "https://khabarnam-intelligence.sardardiiba.workers.dev").replace(/\/$/, "");
const outputDir = process.env.SNAPSHOT_DIR || "feeds";
// Keep the snapshot content deterministic so unchanged feeds do not create commits.
const kinds = ["news", "messenger"];

async function fetchFeed(kind) {
  const url = new URL("/api/feed", base);
  url.searchParams.set("kind", kind);
  url.searchParams.set("limit", "100");
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`${kind} feed returned HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.items)) {
    throw new Error(`${kind} feed response has no items array`);
  }

  const file = path.join(outputDir, `${kind}.json`);
  if (payload.items.length === 0 && fs.existsSync(file)) {
    try {
      const previous = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Array.isArray(previous.items) && previous.items.length > 0) {
        throw new Error(`${kind} feed unexpectedly returned zero items; preserving last known snapshot`);
      }
    } catch (error) {
      if (error.message.includes("preserving last known snapshot")) throw error;
    }
  }

  const itemTimes = payload.items.map(item => Date.parse(item.first_seen_at || item.published_at || "")).filter(Number.isFinite);
  const generatedAt = itemTimes.length ? new Date(Math.max(...itemTimes)).toISOString() : null;

  return {
    schemaVersion: 1,
    snapshot: true,
    kind,
    generatedAt,
    nextCursor: payload.nextCursor ?? null,
    items: payload.items
  };
}

fs.mkdirSync(outputDir, { recursive: true });
const snapshots = await Promise.all(kinds.map(async kind => [kind, await fetchFeed(kind)]));
for (const [kind, snapshot] of snapshots) {
  const target = path.join(outputDir, `${kind}.json`);
  fs.writeFileSync(target, JSON.stringify(snapshot) + "\n");
  console.log(`${kind}: ${snapshot.items.length} items -> ${target}`);
}
