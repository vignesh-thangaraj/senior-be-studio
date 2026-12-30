#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  decorateSessionItem,
  findCurriculumItem,
  getRepoRoot,
  loadCurriculum,
  normalizeSessionId,
  parseCliArgs,
  replacePlaceholders,
  todayIsoDate,
} from './lib/utils.mjs';

export function resolveTargetItem(repoRoot, rawArg) {
  const curriculum = loadCurriculum(repoRoot);
  const normalized = rawArg ? normalizeSessionId(rawArg) : 'NEXT';

  if (normalized === 'NEXT') {
    for (const s of curriculum.sessions) {
      const targetDir = path.join(repoRoot, 'sessions', s.slug);
      if (!fs.existsSync(targetDir)) {
        return decorateSessionItem(s, 'session');
      }
    }
    return null;
  }

  if (!normalized) {
    throw new Error(`Invalid session or extension identifier: "${rawArg}". Use S01-S30, 1-30, E01-E06, or --next.`);
  }

  const item = findCurriculumItem(curriculum, normalized);
  if (!item) {
    throw new Error(`Curriculum entry not found for "${rawArg}" (normalized: ${normalized}).`);
  }
  return item;
}

export function scaffoldSession(repoRoot, rawArg) {
  const item = resolveTargetItem(repoRoot, rawArg);
  if (!item) {
    throw new Error('All 30 core sessions (S01-S30) already exist. Specify an extension (E01-E06) if needed.');
  }

  const targetDir = path.join(repoRoot, item.parentDir, item.slug);
  if (fs.existsSync(targetDir)) {
    throw new Error(`Refusing to overwrite existing directory: ${item.relDir}`);
  }

  const templatesDir = path.join(repoRoot, 'templates');
  const vars = {
    ID: item.id,
    NUMBER: item.number,
    KIND: item.kind,
    PHASE_LABEL: item.phaseLabel,
    TIER: item.tier,
    SLUG: item.slug,
    REL_DIR: item.relDir,
    TOPIC: item.topic,
    CHALLENGE: item.challenge,
    EVIDENCE: item.evidence,
    SIMULATION_SPEC: item.simulationSpec,
  };

  for (const sub of ['assets', 'explainer', 'src', 'tests', 'reference']) {
    fs.mkdirSync(path.join(targetDir, sub), { recursive: true });
  }

  const renders = [
    ['CHALLENGE.template.md', 'CHALLENGE.md'],
    ['README.template.md', 'README.md'],
    ['DECISION_LOG.template.md', 'DECISION_LOG.md'],
    ['explainer.template.svg', 'assets/explainer.svg'],
    ['explainer.template.html', 'explainer/index.html'],
    ['starter.template.ts', 'src/lab.ts'],
    ['test.template.ts', 'tests/lab.spec.ts'],
  ];

  for (const [tplName, outRel] of renders) {
    const rawTpl = fs.readFileSync(path.join(templatesDir, tplName), 'utf8');
    fs.writeFileSync(path.join(targetDir, outRel), replacePlaceholders(rawTpl, vars), 'utf8');
  }

  const referenceCode = [
    '/**',
    ` * ${item.id} · ${item.topic}`,
    ' * Verified Reference Solution (Keep hidden until tests/lab.spec.ts is green!)',
    ' */',
    '',
    'export interface LabInput {',
    '  requestId: string;',
    '  items: number[];',
    '}',
    '',
    'export interface LabResult {',
    '  requestId: string;',
    '  processed: number;',
    '  invariantHeld: boolean;',
    '}',
    '',
    'export async function runSessionLab(input: LabInput): Promise<LabResult> {',
    '  // TODO: Replace with verified production-grade reference implementation for this session.',
    '  return {',
    '    requestId: input.requestId,',
    '    processed: input.items.length,',
    '    invariantHeld: true,',
    '  };',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(targetDir, 'reference', 'lab.ts'), referenceCode, 'utf8');

  const meta = {
    id: item.id,
    kind: item.kind,
    number: item.number,
    phase: item.phase,
    tier: item.tier,
    slug: item.slug,
    folder: item.slug,
    date: todayIsoDate(),
    topic: item.topic,
    summary: `${item.topic} — ${item.challenge}`,
    challenge: item.challenge,
    evidence: item.evidence,
    hasInteractiveExplainer: true,
    entryPoints: {
      challenge: 'CHALLENGE.md',
      readme: 'README.md',
      explainer: 'explainer/index.html',
      svg: 'assets/explainer.svg',
      starter: 'src/lab.ts',
      tests: 'tests/lab.spec.ts',
      reference: 'reference/lab.ts',
      decisionLog: 'DECISION_LOG.md',
    },
  };
  fs.writeFileSync(path.join(targetDir, 'SESSION_META.json'), `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

  return { item, targetDir, meta };
}

function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const repoRoot = getRepoRoot(flags.repo);
  const targetArg = flags.next ? '--next' : positional[0] || '--next';

  if (flags.scaffold) {
    const { item, targetDir } = scaffoldSession(repoRoot, targetArg);
    console.log(`Scaffolded ${item.id} (${item.topic}) -> ${path.relative(repoRoot, targetDir)}`);
    return;
  }

  const item = resolveTargetItem(repoRoot, targetArg);
  if (!item) {
    console.log(JSON.stringify({ status: 'ALL_CORE_SESSIONS_CREATED' }, null, 2));
    return;
  }
  console.log(JSON.stringify(item, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (err) {
    console.error(`[next-session] ${err.message}`);
    process.exit(1);
  }
}
