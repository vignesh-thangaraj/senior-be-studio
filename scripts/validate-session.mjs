#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  findCurriculumItem,
  getRepoRoot,
  listSessionDirs,
  loadCurriculum,
  parseCliArgs,
} from './lib/utils.mjs';

function extractInlineScripts(html) {
  const scripts = [];
  const regex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    scripts.push(match[1]);
  }
  return scripts;
}

function checkRelativeMarkdownLinks(mdText, baseDir, relLabel, errors) {
  const linkRegex = /!?\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(mdText)) !== null) {
    const rawTarget = match[1].trim().split(/\s+/)[0];
    if (
      !rawTarget ||
      rawTarget.startsWith('http://') ||
      rawTarget.startsWith('https://') ||
      rawTarget.startsWith('#') ||
      rawTarget.startsWith('mailto:')
    ) {
      continue;
    }
    const cleanPath = rawTarget.split('#')[0].split('?')[0];
    if (!cleanPath) continue;
    const resolved = path.resolve(baseDir, cleanPath);
    if (!fs.existsSync(resolved)) {
      errors.push(`${relLabel}: broken local link -> ${rawTarget}`);
    }
  }
}

export function validateSessionDir(repoRoot, targetDir) {
  const errors = [];
  const absDir = path.isAbsolute(targetDir) ? targetDir : path.resolve(repoRoot, targetDir);
  const relDir = path.relative(repoRoot, absDir).replaceAll('\\', '/');

  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    return { ok: false, relDir, errors: [`Session directory does not exist: ${relDir}`] };
  }

  const curriculum = loadCurriculum(repoRoot);
  const requiredFiles = [
    'CHALLENGE.md',
    'README.md',
    'DECISION_LOG.md',
    'SESSION_META.json',
    'assets/explainer.svg',
    'explainer/index.html',
    'src/lab.ts',
    'tests/lab.spec.ts',
    'reference/lab.ts',
  ];

  const contents = {};
  for (const rel of requiredFiles) {
    const full = path.join(absDir, rel);
    if (!fs.existsSync(full)) {
      errors.push(`${relDir}: missing required file ${rel}`);
    } else {
      contents[rel] = fs.readFileSync(full, 'utf8');
    }
  }

  // Check for unreplaced template placeholders across all required files
  for (const [rel, text] of Object.entries(contents)) {
    const unreplaced = text.match(/\{\{[A-Z0-9_]+\}\}/g);
    if (unreplaced) {
      errors.push(`${relDir}/${rel}: unreplaced template placeholder(s): ${[...new Set(unreplaced)].join(', ')}`);
    }
    if (text.includes('file:///Users/')) {
      errors.push(`${relDir}/${rel}: contains machine-specific file:///Users/ URL`);
    }
  }

  // Validate SESSION_META.json parity with frozen curriculum
  let meta = null;
  if (contents['SESSION_META.json']) {
    try {
      meta = JSON.parse(contents['SESSION_META.json']);
    } catch (err) {
      errors.push(`${relDir}/SESSION_META.json: invalid JSON (${err.message})`);
    }
  }

  if (meta) {
    const expectedFolder = path.basename(absDir);
    if (meta.folder !== expectedFolder) {
      errors.push(`${relDir}/SESSION_META.json: folder "${meta.folder}" does not match directory "${expectedFolder}"`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) {
      errors.push(`${relDir}/SESSION_META.json: invalid ISO date "${meta.date}"`);
    }
    if (meta.hasInteractiveExplainer !== true) {
      errors.push(`${relDir}/SESSION_META.json: hasInteractiveExplainer must be true`);
    }

    const item = findCurriculumItem(curriculum, meta.id);
    if (!item) {
      errors.push(`${relDir}/SESSION_META.json: id "${meta.id}" not found in docs/curriculum.be.v1.json`);
    } else {
      if (meta.kind !== item.kind) errors.push(`${relDir}/SESSION_META.json: kind mismatch (${meta.kind} vs ${item.kind})`);
      if (meta.number !== item.number) errors.push(`${relDir}/SESSION_META.json: number mismatch (${meta.number} vs ${item.number})`);
      if (meta.slug !== item.slug) errors.push(`${relDir}/SESSION_META.json: slug mismatch (${meta.slug} vs ${item.slug})`);
      if (meta.phase !== item.phase) errors.push(`${relDir}/SESSION_META.json: phase mismatch (${meta.phase} vs ${item.phase})`);
      if (meta.tier !== item.tier) errors.push(`${relDir}/SESSION_META.json: tier mismatch (${meta.tier} vs ${item.tier})`);
      if (meta.topic !== item.topic) errors.push(`${relDir}/SESSION_META.json: topic mismatch with curriculum`);
      if (meta.challenge !== item.challenge) errors.push(`${relDir}/SESSION_META.json: challenge mismatch with curriculum`);
      if (meta.evidence !== item.evidence) errors.push(`${relDir}/SESSION_META.json: evidence mismatch with curriculum`);
    }

    const ep = meta.entryPoints || {};
    for (const key of ['challenge', 'readme', 'explainer', 'svg', 'starter', 'tests', 'reference', 'decisionLog']) {
      if (!ep[key]) {
        errors.push(`${relDir}/SESSION_META.json: missing entryPoints.${key}`);
      } else if (!fs.existsSync(path.join(absDir, ep[key]))) {
        errors.push(`${relDir}/SESSION_META.json: entryPoints.${key} points to missing file ${ep[key]}`);
      }
    }
  }

  // Validate blind CHALLENGE.md
  if (contents['CHALLENGE.md']) {
    const ch = contents['CHALLENGE.md'];
    if (/\bTODO:/i.test(ch)) {
      errors.push(`${relDir}/CHALLENGE.md: still contains unfinished TODO: marker`);
    }
    if (ch.trim().length < 280) {
      errors.push(`${relDir}/CHALLENGE.md: too short (${ch.trim().length} chars); include symptom, reproduction, and evidence`);
    }
    if (!/hypothesis/i.test(ch) || !ch.includes('DECISION_LOG.md')) {
      errors.push(`${relDir}/CHALLENGE.md: must direct learner to record a hypothesis in DECISION_LOG.md first`);
    }
    checkRelativeMarkdownLinks(ch, absDir, `${relDir}/CHALLENGE.md`, errors);
  }

  // Validate deep README.md
  if (contents['README.md']) {
    const md = contents['README.md'];
    if (/\bTODO:/i.test(md)) {
      errors.push(`${relDir}/README.md: still contains unfinished TODO: marker`);
    }
    for (let sec = 1; sec <= 6; sec += 1) {
      if (!new RegExp(`^##\\s+${sec}\\.`, 'm').test(md)) {
        errors.push(`${relDir}/README.md: missing required section heading "## ${sec}."`);
      }
    }
    if (!md.includes('assets/explainer.svg')) {
      errors.push(`${relDir}/README.md: missing inline assets/explainer.svg image`);
    }
    if (!md.includes('```mermaid')) {
      errors.push(`${relDir}/README.md: missing Mermaid architecture diagram`);
    }
    const detailsCount = (md.match(/<details>/gi) || []).length;
    if (detailsCount < 3) {
      errors.push(`${relDir}/README.md: expected at least 3 Predict-First <details> experiment blocks, found ${detailsCount}`);
    }
    if (!md.includes('/explainer/')) {
      errors.push(`${relDir}/README.md: missing GitHub Pages interactive explainer link`);
    }
    checkRelativeMarkdownLinks(md, absDir, `${relDir}/README.md`, errors);
  }

  // Validate DECISION_LOG.md
  if (contents['DECISION_LOG.md']) {
    const dl = contents['DECISION_LOG.md'];
    if (/\bTODO:/i.test(dl)) {
      errors.push(`${relDir}/DECISION_LOG.md: still contains unfinished TODO: marker`);
    }
    if (!/hypothesis/i.test(dl)) {
      errors.push(`${relDir}/DECISION_LOG.md: missing Hypothesis section`);
    }
    const hintsCount = (dl.match(/<details>/gi) || []).length;
    if (hintsCount < 3) {
      errors.push(`${relDir}/DECISION_LOG.md: expected 3 progressive <details> hints, found ${hintsCount}`);
    }
    if (!/transfer/i.test(dl)) {
      errors.push(`${relDir}/DECISION_LOG.md: missing Cross-Domain Transfer section`);
    }
    checkRelativeMarkdownLinks(dl, absDir, `${relDir}/DECISION_LOG.md`, errors);
  }

  // Validate animated zero-JS SVG
  if (contents['assets/explainer.svg']) {
    const svg = contents['assets/explainer.svg'];
    if (!svg.includes('<svg')) errors.push(`${relDir}/assets/explainer.svg: missing <svg> root`);
    if (/<script\b/i.test(svg)) errors.push(`${relDir}/assets/explainer.svg: must not contain <script>`);
    if (!/@keyframes|<animate/i.test(svg)) {
      errors.push(`${relDir}/assets/explainer.svg: must contain CSS @keyframes or SMIL <animate> animation`);
    }
    const externalRefs = svg.replaceAll('http://www.w3.org/2000/svg', '').match(/https?:\/\//gi);
    if (externalRefs) {
      errors.push(`${relDir}/assets/explainer.svg: must not contain external URLs`);
    }
  }

  // Validate zero-CDN interactive Canvas explainer/index.html
  if (contents['explainer/index.html']) {
    const html = contents['explainer/index.html'];
    if (/<main\b[^>]*\bhidden\b/i.test(html)) {
      errors.push(`${relDir}/explainer/index.html: must not hide main content via <main hidden>`);
    }
    if (/(?:src|href)=["']https?:\/\//i.test(html) || /@import\s+url\(["']?https?:\/\//i.test(html)) {
      errors.push(`${relDir}/explainer/index.html: must have zero external CDN URLs`);
    }
    if (!/<canvas\b/i.test(html)) errors.push(`${relDir}/explainer/index.html: missing <canvas> element`);
    if (!/<input\b/i.test(html)) errors.push(`${relDir}/explainer/index.html: missing custom <input> controls`);
    if (!/type=["']range["']/i.test(html)) errors.push(`${relDir}/explainer/index.html: missing timeline range scrubber`);

    const presets = (html.match(/data-preset=["'][^"']+["']/gi) || []).length;
    if (presets < 3) {
      errors.push(`${relDir}/explainer/index.html: expected at least 3 data-preset controls (Typical/Worst/Edge), found ${presets}`);
    }
    if (!/Play/i.test(html) || !/Pause/i.test(html)) {
      errors.push(`${relDir}/explainer/index.html: missing Play/Pause controls`);
    }
    if (!/requestAnimationFrame|setInterval/.test(html)) {
      errors.push(`${relDir}/explainer/index.html: missing animation loop (requestAnimationFrame or setInterval)`);
    }
    if (!/predict/i.test(html)) {
      errors.push(`${relDir}/explainer/index.html: missing Predict-Before-Reveal workflow`);
    }
    if (meta && meta.id) {
      if (!html.includes(`be_notes_${meta.id}`) && !html.includes('"be_notes_"')) {
        errors.push(`${relDir}/explainer/index.html: missing localStorage key be_notes_${meta.id}`);
      }
      if (!html.includes(`be_self_assess_${meta.id}`) && !html.includes('"be_self_assess_"')) {
        errors.push(`${relDir}/explainer/index.html: missing separate localStorage key be_self_assess_${meta.id}`);
      }
    }

    const scripts = extractInlineScripts(html);
    if (scripts.length === 0) {
      errors.push(`${relDir}/explainer/index.html: missing inline <script>`);
    } else {
      scripts.forEach((code, idx) => {
        try {
          new vm.Script(code, { filename: `${relDir}/explainer/index.html#script-${idx}` });
        } catch (err) {
          errors.push(`${relDir}/explainer/index.html: inline script #${idx} JS syntax error: ${err.message}`);
        }
      });
    }
  }

  // Validate starter, tests, and reference separation
  const starter = contents['src/lab.ts'];
  const tests = contents['tests/lab.spec.ts'];
  const reference = contents['reference/lab.ts'];

  if (starter && starter.trim().length < 40) {
    errors.push(`${relDir}/src/lab.ts: starter code is too short`);
  }
  if (tests && !tests.includes('node:test')) {
    errors.push(`${relDir}/tests/lab.spec.ts: must use node:test`);
  }
  if (reference) {
    if (/\bTODO:/i.test(reference)) {
      errors.push(`${relDir}/reference/lab.ts: verified reference must not contain TODO: markers`);
    }
    if (starter && reference.trim() === starter.trim()) {
      errors.push(`${relDir}/reference/lab.ts: reference must differ from broken starter src/lab.ts`);
    }
  }

  return { ok: errors.length === 0, relDir, errors };
}

export function validateAllSessions(repoRoot = getRepoRoot()) {
  const dirs = listSessionDirs(repoRoot);
  const results = dirs.map((d) => validateSessionDir(repoRoot, d.absDir));
  const failed = results.filter((r) => !r.ok);
  return {
    ok: failed.length === 0,
    total: results.length,
    results,
    errors: failed.flatMap((r) => r.errors),
  };
}

function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const repoRoot = getRepoRoot(flags.repo);

  if (flags.all || positional.length === 0) {
    const summary = validateAllSessions(repoRoot);
    if (!summary.ok) {
      console.error('Session validation FAILED:');
      for (const err of summary.errors) console.error(`  - ${err}`);
      process.exit(1);
    }
    console.log(`Session validation PASSED (${summary.total} published session/extension folder(s) verified).`);
    return;
  }

  let hasErrors = false;
  for (const target of positional) {
    const res = validateSessionDir(repoRoot, target);
    if (!res.ok) {
      hasErrors = true;
      console.error(`Validation FAILED for ${res.relDir}:`);
      for (const err of res.errors) console.error(`  - ${err}`);
    } else {
      console.log(`Validation PASSED for ${res.relDir}.`);
    }
  }
  if (hasErrors) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
