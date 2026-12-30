import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getRepoRoot(overrideRoot) {
  if (overrideRoot) return path.resolve(overrideRoot);
  return path.resolve(__dirname, '..', '..');
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function loadCurriculum(repoRoot = getRepoRoot()) {
  const filePath = path.join(repoRoot, 'docs', 'curriculum.be.v1.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function normalizeSessionId(raw) {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (lower === '--next' || lower === 'next') return 'NEXT';

  const pureNum = trimmed.match(/^0*(\d{1,2})$/);
  if (pureNum) {
    const n = Number(pureNum[1]);
    if (n >= 1 && n <= 30) return `S${String(n).padStart(2, '0')}`;
    return null;
  }

  const prefixMatch = trimmed.match(/^([se])0*(\d{1,2})(?:[-_].*)?$/i);
  if (prefixMatch) {
    const kind = prefixMatch[1].toUpperCase();
    const n = Number(prefixMatch[2]);
    if (kind === 'S' && n >= 1 && n <= 30) return `S${String(n).padStart(2, '0')}`;
    if (kind === 'E' && n >= 1 && n <= 6) return `E${String(n).padStart(2, '0')}`;
  }
  return null;
}

export function decorateSessionItem(item, kind) {
  if (kind === 'session') {
    return {
      ...item,
      kind: 'session',
      parentDir: 'sessions',
      relDir: `sessions/${item.slug}`,
      phaseLabel: `Phase ${item.phase} · ${item.phaseTitle}`,
      simulationSpec:
        item.simulationSpec ||
        `Interactive backend visualizer for ${item.topic} in the QA Harness Scenario Review Queue.`,
    };
  }
  return {
    ...item,
    kind: 'extension',
    phase: null,
    tier: 'EXT',
    parentDir: 'extensions',
    relDir: `extensions/${item.slug}`,
    phaseLabel: `Extension Track · ${item.area}`,
    simulationSpec:
      item.simulationSpec ||
      `Interactive backend visualizer for ${item.topic} (${item.area}) in the QA Harness Scenario Review Queue.`,
  };
}

export function getAllCurriculumItems(curriculum) {
  const sessions = (curriculum.sessions || []).map((s) => decorateSessionItem(s, 'session'));
  const extensions = (curriculum.extensions || []).map((e) => decorateSessionItem(e, 'extension'));
  return [...sessions, ...extensions];
}

export function findCurriculumItem(curriculum, raw) {
  const id = normalizeSessionId(raw);
  if (!id || id === 'NEXT') return null;

  if (id.startsWith('S')) {
    const found = (curriculum.sessions || []).find((s) => s.id === id);
    return found ? decorateSessionItem(found, 'session') : null;
  }
  if (id.startsWith('E')) {
    const found = (curriculum.extensions || []).find((e) => e.id === id);
    return found ? decorateSessionItem(found, 'extension') : null;
  }
  return null;
}

export function listSessionDirs(repoRoot = getRepoRoot()) {
  const entries = [];
  const groups = [
    { parentDir: 'sessions', kind: 'session', pattern: /^s\d{2}-[a-z0-9-]+$/ },
    { parentDir: 'extensions', kind: 'extension', pattern: /^e\d{2}-[a-z0-9-]+$/ },
  ];

  for (const { parentDir, kind, pattern } of groups) {
    const base = path.join(repoRoot, parentDir);
    if (!fs.existsSync(base)) continue;
    const dirs = fs
      .readdirSync(base, { withFileTypes: true })
      .filter((d) => d.isDirectory() && pattern.test(d.name))
      .map((d) => d.name)
      .sort();

    for (const folder of dirs) {
      entries.push({
        kind,
        parentDir,
        folder,
        relDir: `${parentDir}/${folder}`,
        absDir: path.join(base, folder),
      });
    }
  }
  return entries;
}

export function listPublishedSessions(repoRoot = getRepoRoot()) {
  const dirs = listSessionDirs(repoRoot);
  const published = [];

  for (const entry of dirs) {
    const metaPath = path.join(entry.absDir, 'SESSION_META.json');
    if (!fs.existsSync(metaPath)) continue;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    published.push({
      ...entry,
      meta,
    });
  }

  published.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'session' ? -1 : 1;
    return (a.meta.number || 0) - (b.meta.number || 0);
  });

  return published;
}

export function replacePlaceholders(template, vars) {
  let out = template;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, String(value ?? ''));
  }
  return out;
}

export function runCommand(command, args, opts = {}) {
  const childEnv = { ...process.env, ...(opts.env || {}) };
  // Prevent Node 22 nested `node --test` processes from exiting 0 on test failures.
  delete childEnv.NODE_TEST_CONTEXT;

  return spawnSync(command, args, {
    cwd: opts.cwd || getRepoRoot(),
    encoding: 'utf8',
    env: childEnv,
    stdio: opts.stdio || 'pipe',
  });
}

export function parseCliArgs(argv) {
  const flags = {};
  const positional = [];

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--next') {
      flags.next = true;
    } else if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const nextVal = argv[i + 1];
        if (nextVal && !nextVal.startsWith('--') && ['repo', 'message'].includes(key)) {
          flags[key] = nextVal;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(token);
    }
  }

  return { flags, positional };
}

export function getGitHubUrls(repoRoot = getRepoRoot()) {
  let owner = 'vignesh-thangaraj';
  let repo = 'senior-be-studio';

  const res = runCommand('git', ['remote', 'get-url', 'origin'], { cwd: repoRoot });
  if (res.status === 0 && res.stdout) {
    const remote = res.stdout.trim();
    const match = remote.match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/i);
    if (match) {
      owner = match[1];
      repo = match[2];
    }
  }

  return {
    owner,
    repo,
    repoUrl: `https://github.com/${owner}/${repo}`,
    pagesUrl: `https://${owner}.github.io/${repo}`,
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
