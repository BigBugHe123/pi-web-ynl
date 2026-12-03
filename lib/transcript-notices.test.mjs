import assert from "node:assert/strict";
import test from "node:test";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { tsconfigPaths: true });
const {
  formatCacheWarmCost,
  formatNoticeTokens,
  summarizeCacheMisses,
} = await jiti.import("./transcript-notices.ts");

test("client helpers format token and cost fixtures and add up a fold's misses", () => {
  for (const [count, expected] of [[0, "0"], [999, "999"], [1_000, "1.0k"], [8_499, "8.5k"], [9_999, "10.0k"], [10_000, "10k"], [85_312, "85k"], [999_999, "1000k"], [1_000_000, "1.0M"], [1_250_000, "1.3M"], [12_000_000, "12M"]]) {
    assert.equal(formatNoticeTokens(count), expected);
  }
  assert.equal(formatCacheWarmCost(0.0123), "$0.0123");
  assert.equal(formatCacheWarmCost(0.5), "$0.500");
  assert.equal(formatCacheWarmCost(0.000123), "$0.000123");

  const miss = (missedTokens, missedCost) => ({ transcriptNotices: [{ kind: "cache_miss", missedTokens, missedCost }] });
  assert.equal(summarizeCacheMisses([{ role: "user" }]), undefined);
  assert.deepEqual(
    summarizeCacheMisses([miss(60_000, 0.4), { transcriptNotices: [{ kind: "thinking_dropped", count: 1 }] }, miss(25_000, 0.02)]),
    { count: 2, missedTokens: 85_000, missedCost: 0.42000000000000004 },
  );
});
