/**
 * Pure TypeScript Domain Model — QA Harness Scenario Review Queue (Zero NestJS / HTTP coupling).
 * Core invariants:
 *  1. Only a `pending` revision may receive a decision (approve / reject / revision_requested).
 *  2. Rejections and revision requests require a non-empty reason (>= 3 chars).
 *  3. Each new revision preserves all earlier revisions untouched and starts in `pending`.
 *  4. Each approved revision emits exactly ONE deterministic downstream test-generation job spec.
 */

export type RevisionStatus = "pending" | "approved" | "rejected" | "revision_requested";
export type DecisionKind = "approved" | "rejected" | "revision_requested";

export interface ScenarioRevision {
  readonly id: string;
  readonly scenarioId: string;
  readonly revisionNumber: number;
  readonly payload: Record<string, unknown>;
  readonly status: RevisionStatus;
  readonly version: number;
  readonly decision?: {
    readonly reviewerId: string;
    readonly decision: DecisionKind;
    readonly reason?: string;
    readonly decidedAt: string;
  };
}

export interface DownstreamJobSpec {
  readonly jobId: string;
  readonly revisionId: string;
  readonly scenarioId: string;
  readonly dedupKey: string;
}

export class DomainRuleError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "DomainRuleError";
    this.code = code;
  }
}

export function applyReviewDecision(
  revision: ScenarioRevision,
  input: {
    reviewerId: string;
    decision: DecisionKind;
    reason?: string;
    expectedVersion: number;
    nowIso?: string;
  },
): { updated: ScenarioRevision; jobToEnqueue: DownstreamJobSpec | null } {
  if (revision.version !== input.expectedVersion) {
    throw new DomainRuleError(
      "VERSION_CONFLICT",
      `Revision ${revision.id} version mismatch: expected ${input.expectedVersion}, actual ${revision.version}.`,
    );
  }
  if (revision.status !== "pending") {
    throw new DomainRuleError(
      "INVALID_TRANSITION",
      `Revision ${revision.id} is already "${revision.status}" and cannot transition to "${input.decision}". Submit a new revision instead.`,
    );
  }

  const trimmedReason = input.reason?.trim();
  if (input.decision !== "approved" && (!trimmedReason || trimmedReason.length < 3)) {
    throw new DomainRuleError(
      "REASON_REQUIRED",
      `Decision "${input.decision}" requires a clear reason (>= 3 chars).`,
    );
  }

  const updated: ScenarioRevision = {
    ...revision,
    status: input.decision,
    version: revision.version + 1,
    decision: {
      reviewerId: input.reviewerId,
      decision: input.decision,
      reason: trimmedReason || undefined,
      decidedAt: input.nowIso ?? new Date().toISOString(),
    },
  };

  const jobToEnqueue: DownstreamJobSpec | null =
    input.decision === "approved"
      ? {
          jobId: `job-${revision.id}`,
          revisionId: revision.id,
          scenarioId: revision.scenarioId,
          dedupKey: `testgen:${revision.id}`,
        }
      : null;

  return { updated, jobToEnqueue };
}

export function createNextRevision(
  existingRevisions: readonly ScenarioRevision[],
  scenarioId: string,
  payload: Record<string, unknown>,
): ScenarioRevision[] {
  const maxNum = existingRevisions.reduce((m, r) => Math.max(m, r.revisionNumber), 0);
  const nextNum = maxNum + 1;
  const next: ScenarioRevision = {
    id: `${scenarioId}-rev-${nextNum}`,
    scenarioId,
    revisionNumber: nextNum,
    payload,
    status: "pending",
    version: 1,
  };
  return [...existingRevisions, next];
}
