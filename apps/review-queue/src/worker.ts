import { Pool } from "pg";

/**
 * QA Harness Background Outbox Relay & Idempotent Test-Generation Worker.
 * Polls unpublished `outbox_events` and ensures AT MOST ONE row exists in
 * `test_generation_jobs` per approved `revision_id` (safe across retries & crashes).
 */
async function runWorker() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL is required to run review-queue worker.");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: dbUrl, max: 5 });
  let running = true;

  for (const sig of ["SIGTERM", "SIGINT"] as const) {
    process.on(sig, async () => {
      running = false;
      console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event: "worker_shutdown", signal: sig }));
      await pool.end();
      process.exit(0);
    });
  }

  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event: "worker_started" }));
  while (running) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const batch = await client.query(
        `SELECT id, aggregate_id, payload, trace_id FROM outbox_events WHERE published_at IS NULL ORDER BY created_at ASC LIMIT 10 FOR UPDATE SKIP LOCKED`,
      );
      for (const ev of batch.rows) {
        const p = ev.payload;
        await client.query(
          `INSERT INTO test_generation_jobs (id, revision_id, project_id, status, attempts) VALUES ($1, $2, $3, 'queued', 1) ON CONFLICT (revision_id) DO NOTHING`,
          [p.jobId, p.revisionId, p.projectId],
        );
        await client.query(`UPDATE outbox_events SET published_at = NOW() WHERE id = $1`, [ev.id]);
        console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", event: "job_materialized", outboxId: ev.id, revisionId: p.revisionId, traceId: ev.trace_id }));
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", event: "worker_batch_error", error: String(err) }));
    } finally {
      client.release();
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
}

runWorker();
