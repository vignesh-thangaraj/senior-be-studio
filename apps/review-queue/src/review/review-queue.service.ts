import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
} from "@nestjs/common";
import { Pool } from "pg";
import { applyReviewDecision, DomainRuleError, type ScenarioRevision } from "@senior-be/domain";
import { SubmitDecisionSchema } from "@senior-be/contracts";

@Injectable()
export class ReviewQueueService implements OnModuleDestroy {
  private readonly pool: Pool | null;
  private shuttingDown = false;

  constructor() {
    this.pool = process.env.DATABASE_URL
      ? new Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
      : null;
  }

  markShuttingDown() {
    this.shuttingDown = true;
  }

  isReady(): boolean {
    return !this.shuttingDown;
  }

  async checkDatabase(): Promise<boolean> {
    if (!this.pool) return true;
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  async listRevisions(projectId: string, status = "all", limit = 20) {
    if (!this.pool) {
      return { projectId, items: [], note: "Set DATABASE_URL (via docker compose up -d) to query Postgres." };
    }
    const params: unknown[] = [projectId];
    let where = "s.project_id = $1";
    if (status !== "all") {
      params.push(status);
      where += ` AND r.status = $${params.length}`;
    }
    params.push(Math.min(100, Math.max(1, limit)));
    const sql = `
      SELECT r.id, r.scenario_id, s.title, r.revision_number, r.status, r.version, r.created_at
      FROM scenario_revisions r
      INNER JOIN scenarios s ON s.id = r.scenario_id
      WHERE ${where}
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $${params.length}
    `;
    const res = await this.pool.query(sql, params);
    return { projectId, items: res.rows };
  }

  async submitDecision(revisionId: string, body: unknown, reviewerId: string, requestId?: string) {
    const parsed = SubmitDecisionSchema.safeParse(body);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[issue.path.join(".") || "body"] = issue.message;
      throw new BadRequestException({
        type: "https://senior-be-studio/problems/validation-error",
        title: "Validation Failed",
        status: 400,
        detail: "Review decision payload failed schema validation.",
        requestId,
        errors,
      });
    }
    if (!this.pool) {
      throw new BadRequestException("DATABASE_URL is required — start infra via `docker compose up -d`.");
    }

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const found = await client.query(
        `SELECT r.*, s.project_id FROM scenario_revisions r JOIN scenarios s ON s.id = r.scenario_id WHERE r.id = $1 FOR UPDATE`,
        [revisionId],
      );
      if (found.rowCount === 0) {
        throw new NotFoundException({
          type: "https://senior-be-studio/problems/not-found",
          title: "Revision Not Found",
          status: 404,
          detail: `Revision ${revisionId} does not exist.`,
          requestId,
        });
      }
      const row = found.rows[0];
      const domainRev: ScenarioRevision = {
        id: row.id,
        scenarioId: row.scenario_id,
        revisionNumber: row.revision_number,
        payload: row.payload,
        status: row.status,
        version: row.version,
      };

      const { updated, jobToEnqueue } = applyReviewDecision(domainRev, {
        reviewerId,
        decision: parsed.data.decision,
        reason: parsed.data.reason,
        expectedVersion: parsed.data.expectedVersion,
      });

      await client.query(
        `UPDATE scenario_revisions SET status = $1, version = $2 WHERE id = $3`,
        [updated.status, updated.version, revisionId],
      );
      await client.query(
        `INSERT INTO review_decisions (id, revision_id, reviewer_id, decision, reason) VALUES ($1, $2, $3, $4, $5)`,
        [`dec-${revisionId}`, revisionId, reviewerId, updated.status, parsed.data.reason ?? null],
      );
      await client.query(
        `INSERT INTO review_audit_logs (project_id, revision_id, actor_id, action, request_id) VALUES ($1, $2, $3, $4, $5)`,
        [row.project_id, revisionId, reviewerId, updated.status, requestId ?? null],
      );

      if (jobToEnqueue) {
        await client.query(
          `INSERT INTO outbox_events (id, aggregate_id, event_type, payload, trace_id) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`,
          [
            `outbox-${revisionId}`,
            revisionId,
            "scenario.revision.approved",
            JSON.stringify({ ...jobToEnqueue, projectId: row.project_id }),
            requestId ?? null,
          ],
        );
      }

      await client.query("COMMIT");
      return { revision: updated, jobQueued: Boolean(jobToEnqueue) };
    } catch (err) {
      await client.query("ROLLBACK");
      if (err instanceof DomainRuleError) {
        throw new ConflictException({
          type: `https://senior-be-studio/problems/${err.code.toLowerCase()}`,
          title: err.code,
          status: 409,
          detail: err.message,
          requestId,
        });
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy() {
    this.shuttingDown = true;
    if (this.pool) await this.pool.end();
  }
}
