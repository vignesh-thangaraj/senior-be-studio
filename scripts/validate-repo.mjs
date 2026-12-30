#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { getRepoRoot, loadCurriculum, parseCliArgs } from './lib/utils.mjs';

function extractInlineScripts(html) {
  const scripts = [];
  const regex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    scripts.push(match[1]);
  }
  return scripts;
}

export function validateRepo(repoRoot = getRepoRoot()) {
  const errors = [];
  const warnings = [];

  const checkFile = (relPath) => {
    const full = path.join(repoRoot, relPath);
    if (!fs.existsSync(full)) {
      errors.push(`Missing required repository file: ${relPath}`);
      return null;
    }
    return fs.readFileSync(full, 'utf8');
  };

  // 1. Validate frozen curriculum
  let curriculum;
  try {
    curriculum = loadCurriculum(repoRoot);
  } catch (err) {
    errors.push(`Failed to load docs/curriculum.be.v1.json: ${err.message}`);
    return { ok: false, errors, warnings, stats: {} };
  }

  const sessions = Array.isArray(curriculum.sessions) ? curriculum.sessions : [];
  const extensions = Array.isArray(curriculum.extensions) ? curriculum.extensions : [];

  if (curriculum.totalSessions !== 30 || sessions.length !== 30) {
    errors.push(`Expected 30 core sessions, found totalSessions=${curriculum.totalSessions}, length=${sessions.length}`);
  }
  if (curriculum.totalExtensions !== 6 || extensions.length !== 6) {
    errors.push(`Expected 6 extensions, found totalExtensions=${curriculum.totalExtensions}, length=${extensions.length}`);
  }

  let p0Count = 0;
  let p1Count = 0;
  const seenSlugs = new Set();

  sessions.forEach((s, idx) => {
    const expectedNum = idx + 1;
    const expectedId = `S${String(expectedNum).padStart(2, '0')}`;
    if (s.id !== expectedId) errors.push(`Session index ${idx} expected id ${expectedId}, got ${s.id}`);
    if (s.number !== expectedNum) errors.push(`Session ${s.id} expected number ${expectedNum}, got ${s.number}`);
    if (!/^s\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.slug || '')) {
      errors.push(`Session ${s.id} has invalid slug: ${s.slug}`);
    }
    if (seenSlugs.has(s.slug)) errors.push(`Duplicate slug detected: ${s.slug}`);
    seenSlugs.add(s.slug);

    if (s.tier === 'P0') p0Count += 1;
    else if (s.tier === 'P1') p1Count += 1;
    else errors.push(`Session ${s.id} has invalid tier: ${s.tier}`);

    if (!Number.isInteger(s.phase) || s.phase < 1 || s.phase > 5) {
      errors.push(`Session ${s.id} has invalid phase: ${s.phase}`);
    }
    for (const field of ['phaseTitle', 'topic', 'challenge', 'evidence', 'simulationSpec']) {
      if (!s[field] || String(s[field]).trim().length < 8) {
        errors.push(`Session ${s.id} missing or too-short field: ${field}`);
      }
    }
  });

  if (p0Count !== 25 || p1Count !== 5) {
    errors.push(`Expected P0=25 and P1=5 sessions, got P0=${p0Count}, P1=${p1Count}`);
  }

  extensions.forEach((e, idx) => {
    const expectedNum = idx + 1;
    const expectedId = `E${String(expectedNum).padStart(2, '0')}`;
    if (e.id !== expectedId) errors.push(`Extension index ${idx} expected id ${expectedId}, got ${e.id}`);
    if (e.number !== expectedNum) errors.push(`Extension ${e.id} expected number ${expectedNum}, got ${e.number}`);
    if (!/^e\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.slug || '')) {
      errors.push(`Extension ${e.id} has invalid slug: ${e.slug}`);
    }
    if (seenSlugs.has(e.slug)) errors.push(`Duplicate extension slug: ${e.slug}`);
    seenSlugs.add(e.slug);

    for (const field of ['area', 'topic', 'whenToPull', 'challenge', 'evidence']) {
      if (!e[field] || String(e[field]).trim().length < 6) {
        errors.push(`Extension ${e.id} missing or too-short field: ${field}`);
      }
    }
  });

  // 2. Validate Docker Compose & Postgres schema
  const compose = checkFile('docker-compose.yml');
  if (compose) {
    for (const token of ['postgres', 'redis', 'rabbitmq', 'review-queue-api', 'review-queue-worker', 'jaeger', 'healthcheck']) {
      if (!compose.includes(token)) errors.push(`docker-compose.yml missing expected service/config: ${token}`);
    }
  }

  const initSql = checkFile('infra/postgres/init.sql');
  if (initSql) {
    for (const tbl of [
      'projects',
      'scenarios',
      'scenario_revisions',
      'review_decisions',
      'review_audit_logs',
      'test_generation_jobs',
      'outbox_events',
      'idempotency_keys',
    ]) {
      if (!initSql.includes(tbl)) errors.push(`infra/postgres/init.sql missing required table: ${tbl}`);
    }
  }

  // 3. Validate shared QA Harness packages & NestJS app
  const contracts = checkFile('packages/contracts/src/index.ts');
  if (contracts && !contracts.includes('ProblemDetailsSchema')) {
    errors.push('packages/contracts/src/index.ts missing RFC 9457 ProblemDetailsSchema');
  }
  checkFile('packages/domain/src/review-lifecycle.ts');
  checkFile('packages/domain/test/review-lifecycle.spec.ts');
  checkFile('apps/review-queue/Dockerfile');
  checkFile('apps/review-queue/src/main.ts');
  checkFile('apps/review-queue/src/worker.ts');
  checkFile('apps/review-queue/src/review/review-queue.service.ts');
  checkFile('apps/review-queue/src/review/review-queue.controller.ts');
  checkFile('.github/workflows/validate.yml');

  // 4. Validate README markers, AGENTS, AGENT_SETUP (<= 200-char prompt!), learning-quality guide
  const readme = checkFile('README.md');
  if (readme) {
    for (const marker of ['<!-- BE_STATS_START -->', '<!-- BE_STATS_END -->', '<!-- BE_INDEX_START -->', '<!-- BE_INDEX_END -->']) {
      if (!readme.includes(marker)) errors.push(`README.md missing portal marker: ${marker}`);
    }
  }

  const agents = checkFile('AGENTS.md');
  if (agents && !agents.includes('docs/learning-quality/README.md')) {
    errors.push('AGENTS.md must reference docs/learning-quality/README.md');
  }

  const agentSetup = checkFile('AGENT_SETUP.md');
  if (agentSetup) {
    if (!agentSetup.includes('docs/learning-quality/README.md')) {
      errors.push('AGENT_SETUP.md must reference docs/learning-quality/README.md');
    }
    const promptBlock = agentSetup.match(/```text\n([\s\S]*?)\n```/);
    if (!promptBlock) {
      errors.push('AGENT_SETUP.md missing ```text``` OpenBot UI system prompt block');
    } else {
      const promptText = promptBlock[1].trim();
      if (promptText.length > 200) {
        errors.push(`AGENT_SETUP.md OpenBot UI prompt exceeds 200-char limit (${promptText.length} chars)`);
      }
    }
  }

  checkFile('docs/learning-quality/README.md');

  // 5. Validate isolated be-* skills
  for (const skillName of ['be-studio-builder', 'be-canvas-explainer', 'be-curriculum-manager']) {
    const rel = `skills/${skillName}/SKILL.md`;
    const text = checkFile(rel);
    if (!text) continue;
    const fm = text.match(/^---\n([\s\S]*?)\n---/);
    if (!fm) {
      errors.push(`${rel} missing YAML frontmatter`);
    } else {
      if (!fm[1].includes(`name: ${skillName}`)) errors.push(`${rel} frontmatter name mismatch`);
      if (!fm[1].includes('description:')) errors.push(`${rel} missing description in frontmatter`);
      if (!fm[1].includes('example-prompt:')) errors.push(`${rel} missing example-prompt in frontmatter`);
    }
    if (text.includes('file:///Users/')) {
      errors.push(`${rel} contains machine-specific file:///Users/ path`);
    }
  }

  // 6. Validate templates
  const metaSchemaRaw = checkFile('templates/SESSION_META.schema.json');
  if (metaSchemaRaw) {
    try {
      JSON.parse(metaSchemaRaw);
    } catch (err) {
      errors.push(`templates/SESSION_META.schema.json is invalid JSON: ${err.message}`);
    }
  }

  checkFile('templates/CHALLENGE.template.md');
  checkFile('templates/README.template.md');
  checkFile('templates/DECISION_LOG.template.md');
  checkFile('templates/starter.template.ts');
  checkFile('templates/test.template.ts');

  const tplSvg = checkFile('templates/explainer.template.svg');
  if (tplSvg) {
    if (/<script\b/i.test(tplSvg)) errors.push('templates/explainer.template.svg must not contain <script>');
    if (!/@keyframes|<animate/i.test(tplSvg)) errors.push('templates/explainer.template.svg must include animation');
  }

  const tplHtml = checkFile('templates/explainer.template.html');
  if (tplHtml) {
    if (/<main\b[^>]*\bhidden\b/i.test(tplHtml)) {
      errors.push('templates/explainer.template.html must not hide content with <main hidden>');
    }
    if (/(?:src|href)=["']https?:\/\//i.test(tplHtml) || /@import\s+url\(["']?https?:\/\//i.test(tplHtml)) {
      errors.push('templates/explainer.template.html must have zero external CDN URLs');
    }
    const scripts = extractInlineScripts(tplHtml);
    if (scripts.length === 0) {
      errors.push('templates/explainer.template.html missing inline <script>');
    } else {
      scripts.forEach((code, idx) => {
        try {
          new vm.Script(code, { filename: `explainer.template.html#script-${idx}` });
        } catch (err) {
          errors.push(`templates/explainer.template.html script #${idx} syntax error: ${err.message}`);
        }
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      sessions: sessions.length,
      p0: p0Count,
      p1: p1Count,
      extensions: extensions.length,
    },
  };
}

function main() {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const repoRoot = getRepoRoot(flags.repo);
  const result = validateRepo(repoRoot);

  if (!result.ok) {
    console.error('Repository validation FAILED:');
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `Repository validation PASSED (sessions=${result.stats.sessions}, P0=${result.stats.p0}, P1=${result.stats.p1}, extensions=${result.stats.extensions}).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
