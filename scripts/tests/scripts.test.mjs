import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { getRepoRoot, normalizeSessionId } from '../lib/utils.mjs';
import { validateRepo } from '../validate-repo.mjs';
import { resolveTargetItem, scaffoldSession } from '../next-session.mjs';
import { validateSessionDir } from '../validate-session.mjs';
import { updatePortal } from '../update-portal.mjs';

const REAL_REPO = getRepoRoot();

function createTempRepoFixture() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'senior-be-studio-test-'));
  for (const rel of [
    'README.md',
    'AGENTS.md',
    'AGENT_SETUP.md',
    'docker-compose.yml',
    'docs',
    'infra',
    'packages',
    'apps',
    'skills',
    'templates',
  ]) {
    fs.cpSync(path.join(REAL_REPO, rel), path.join(tmpDir, rel), { recursive: true });
  }
  return tmpDir;
}

function finalizeScaffoldedSession(targetDir) {
  for (const rel of ['CHALLENGE.md', 'README.md', 'DECISION_LOG.md', 'reference/lab.ts']) {
    const filePath = path.join(targetDir, rel);
    const updated = fs
      .readFileSync(filePath, 'utf8')
      .replaceAll('TODO:', 'Verified:');
    fs.writeFileSync(filePath, updated, 'utf8');
  }
}

test('validateRepo passes cleanly on repository root with 30 sessions (25 P0, 5 P1) and 6 extensions', () => {
  const res = validateRepo(REAL_REPO);
  assert.equal(res.ok, true, `Expected repo validation to pass, got: ${res.errors.join('; ')}`);
  assert.equal(res.stats.sessions, 30);
  assert.equal(res.stats.p0, 25);
  assert.equal(res.stats.p1, 5);
  assert.equal(res.stats.extensions, 6);
});

test('normalizeSessionId handles sessions, numbers, slugs, extensions, and rejects invalid ids', () => {
  assert.equal(normalizeSessionId('S01'), 'S01');
  assert.equal(normalizeSessionId('1'), 'S01');
  assert.equal(normalizeSessionId('01'), 'S01');
  assert.equal(normalizeSessionId('s17-concurrent-writes-optimistic-row-locks'), 'S17');
  assert.equal(normalizeSessionId('e3'), 'E03');
  assert.equal(normalizeSessionId('E06'), 'E06');
  assert.equal(normalizeSessionId('--next'), 'NEXT');
  assert.equal(normalizeSessionId('S31'), null);
  assert.equal(normalizeSessionId('E07'), null);
  assert.equal(normalizeSessionId('unknown'), null);
});

test('pilot scaffolding and validation across S01, S17, S25, and E03 in isolated fixture', () => {
  const tmpDir = createTempRepoFixture();
  try {
    for (const id of ['S01', 'S17', 'S25', 'E03']) {
      const { item, targetDir } = scaffoldSession(tmpDir, id);

      // Raw scaffold MUST fail validation because TODO: placeholders remain
      const rawCheck = validateSessionDir(tmpDir, targetDir);
      assert.equal(rawCheck.ok, false, `Raw scaffold for ${id} should fail until TODOs are replaced`);
      assert.ok(rawCheck.errors.some((e) => e.includes('TODO:')));

      // Duplicate scaffold MUST refuse to overwrite
      assert.throws(() => scaffoldSession(tmpDir, id), /Refusing to overwrite/);

      // Completing TODOs turns validation green
      finalizeScaffoldedSession(targetDir);
      const completedCheck = validateSessionDir(tmpDir, targetDir);
      assert.equal(
        completedCheck.ok,
        true,
        `Finalized ${item.id} failed validation: ${completedCheck.errors.join('; ')}`,
      );
    }

    // --next should skip S01 and select S02
    const nextItem = resolveTargetItem(tmpDir, '--next');
    assert.equal(nextItem.id, 'S02');

    // Portal update & check round-trip
    const firstUpdate = updatePortal(tmpDir);
    assert.equal(firstUpdate.publishedCount, 4);

    const checkRun = updatePortal(tmpDir, { checkOnly: true });
    assert.equal(checkRun.drifted, false);

    // Generated portal index.html inline script must parse cleanly and have zero external CDN scripts
    const portalHtml = fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8');
    assert.equal(/<script[^>]*src=["']https?:\/\//i.test(portalHtml), false);
    const scriptMatch = portalHtml.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch, 'index.html should contain inline <script>');
    assert.doesNotThrow(() => new vm.Script(scriptMatch[1], { filename: 'index.html' }));

    const readme = fs.readFileSync(path.join(tmpDir, 'README.md'), 'utf8');
    assert.ok(readme.includes('**Published Sessions:** 3 / 30'));
    assert.ok(readme.includes('**Extensions (`E01`–`E06`):** 1 / 6'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('validateSessionDir catches broken JS, external CDN, meta drift, missing CHALLENGE.md, and leaked reference', () => {
  const tmpDir = createTempRepoFixture();
  try {
    const { targetDir } = scaffoldSession(tmpDir, 'S08');
    finalizeScaffoldedSession(targetDir);
    assert.equal(validateSessionDir(tmpDir, targetDir).ok, true);

    // 1. Broken JS in explainer/index.html
    const htmlPath = path.join(targetDir, 'explainer', 'index.html');
    const goodHtml = fs.readFileSync(htmlPath, 'utf8');
    fs.writeFileSync(htmlPath, goodHtml.replace('rebuild();', 'rebuild((('), 'utf8');
    let res = validateSessionDir(tmpDir, targetDir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('JS syntax error')));

    // 2. External CDN URL in explainer/index.html
    fs.writeFileSync(htmlPath, goodHtml.replace('<head>', '<head><script src="https://cdn.example.com/lib.js"></script>'), 'utf8');
    res = validateSessionDir(tmpDir, targetDir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('zero external CDN URLs')));
    fs.writeFileSync(htmlPath, goodHtml, 'utf8');

    // 3. Curriculum metadata drift
    const metaPath = path.join(targetDir, 'SESSION_META.json');
    const goodMeta = fs.readFileSync(metaPath, 'utf8');
    fs.writeFileSync(metaPath, goodMeta.replace('"tier": "P0"', '"tier": "P1"'), 'utf8');
    res = validateSessionDir(tmpDir, targetDir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('tier mismatch')));
    fs.writeFileSync(metaPath, goodMeta, 'utf8');

    // 4. Starter identical to reference
    const starterPath = path.join(targetDir, 'src', 'lab.ts');
    const refPath = path.join(targetDir, 'reference', 'lab.ts');
    const goodRef = fs.readFileSync(refPath, 'utf8');
    fs.writeFileSync(refPath, fs.readFileSync(starterPath, 'utf8').replaceAll('TODO:', 'Verified:'), 'utf8');
    fs.writeFileSync(starterPath, fs.readFileSync(refPath, 'utf8'), 'utf8');
    res = validateSessionDir(tmpDir, targetDir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('reference must differ from broken starter')));
    fs.writeFileSync(refPath, goodRef, 'utf8');

    // 5. Missing CHALLENGE.md
    fs.unlinkSync(path.join(targetDir, 'CHALLENGE.md'));
    res = validateSessionDir(tmpDir, targetDir);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('missing required file CHALLENGE.md')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
