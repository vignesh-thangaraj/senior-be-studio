import test from "node:test";
import assert from "node:assert/strict";
import { ReviewQueueService } from "../src/review/review-queue.service.ts";

test("ReviewQueueService readiness flips cleanly to false on shutdown", async () => {
  const prev = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  const svc = new ReviewQueueService();
  assert.equal(svc.isReady(), true);
  svc.markShuttingDown();
  assert.equal(svc.isReady(), false);
  await svc.onModuleDestroy();
  if (prev) process.env.DATABASE_URL = prev;
});
