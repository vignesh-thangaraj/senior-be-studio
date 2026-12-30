import test from "node:test";
import assert from "node:assert/strict";
import {
  applyReviewDecision,
  createNextRevision,
  DomainRuleError,
  type ScenarioRevision,
} from "../src/review-lifecycle.ts";

const baseRevision: ScenarioRevision = {
  id: "scen-101-rev-1",
  scenarioId: "scen-101",
  revisionNumber: 1,
  payload: { steps: ["init", "assert"] },
  status: "pending",
  version: 1,
};

test("approving a pending revision increments version and emits one deterministic job spec", () => {
  const { updated, jobToEnqueue } = applyReviewDecision(baseRevision, {
    reviewerId: "rev-alice",
    decision: "approved",
    expectedVersion: 1,
    nowIso: "2026-12-30T10:00:00.000Z",
  });
  assert.equal(updated.status, "approved");
  assert.equal(updated.version, 2);
  assert.deepEqual(jobToEnqueue, {
    jobId: "job-scen-101-rev-1",
    revisionId: "scen-101-rev-1",
    scenarioId: "scen-101",
    dedupKey: "testgen:scen-101-rev-1",
  });
});

test("rejects invalid transitions, missing reasons, and stale expectedVersion while preserving prior revisions", () => {
  assert.throws(
    () =>
      applyReviewDecision(baseRevision, {
        reviewerId: "rev-alice",
        decision: "rejected",
        reason: "no",
        expectedVersion: 1,
      }),
    (err: unknown) => err instanceof DomainRuleError && err.code === "REASON_REQUIRED",
  );

  const { updated: rejected, jobToEnqueue } = applyReviewDecision(baseRevision, {
    reviewerId: "rev-alice",
    decision: "revision_requested",
    reason: "Add timeout assertion step",
    expectedVersion: 1,
  });
  assert.equal(jobToEnqueue, null);

  assert.throws(
    () =>
      applyReviewDecision(rejected, {
        reviewerId: "rev-bob",
        decision: "approved",
        expectedVersion: 2,
      }),
    (err: unknown) => err instanceof DomainRuleError && err.code === "INVALID_TRANSITION",
  );

  const history = createNextRevision([rejected], "scen-101", { steps: ["init", "timeout", "assert"] });
  assert.equal(history.length, 2);
  assert.equal(history[0].status, "revision_requested");
  assert.equal(history[1].status, "pending");
  assert.equal(history[1].revisionNumber, 2);
});
