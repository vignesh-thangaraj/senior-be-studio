#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGitHubUrls, getRepoRoot, parseCliArgs, runCommand } from './lib/utils.mjs';
import { validateRepo } from './validate-repo.mjs';
import { validateSessionDir } from './validate-session.mjs';
import { updatePortal } from './update-portal.mjs';

function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const repoRoot = getRepoRoot(flags.repo);
  const target = positional[0];

  if (!target) {
    console.error('Usage: node scripts/publish-session.mjs <sessions/sNN-slug|extensions/eNN-slug> [--no-push]');
    process.exit(1);
  }

  const repoCheck = validateRepo(repoRoot);
  if (!repoCheck.ok) {
    console.error('Repository validation FAILED:');
    for (const err of repoCheck.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  const sessionCheck = validateSessionDir(repoRoot, target);
  if (!sessionCheck.ok) {
    console.error(`Session validation FAILED for ${sessionCheck.relDir}:`);
    for (const err of sessionCheck.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  updatePortal(repoRoot);

  const meta = JSON.parse(fs.readFileSync(path.join(repoRoot, sessionCheck.relDir, 'SESSION_META.json'), 'utf8'));
  const commitMsg = flags.message || `feat(${meta.id}): publish ${meta.topic}`;

  const addRes = runCommand('git', ['add', sessionCheck.relDir, 'README.md', 'index.html'], { cwd: repoRoot });
  if (addRes.status !== 0) {
    console.error(`git add failed: ${addRes.stderr}`);
    process.exit(1);
  }

  const diffRes = runCommand('git', ['diff', '--cached', '--quiet'], { cwd: repoRoot });
  if (diffRes.status !== 0) {
    const commitRes = runCommand('git', ['commit', '-m', commitMsg], { cwd: repoRoot });
    if (commitRes.status !== 0) {
      console.error(`git commit failed: ${commitRes.stderr || commitRes.stdout}`);
      process.exit(1);
    }
    console.log(commitRes.stdout.trim());
  } else {
    console.log('No new staged changes to commit.');
  }

  if (!flags['no-push']) {
    const pushRes = runCommand('git', ['push', 'origin', 'main'], { cwd: repoRoot });
    if (pushRes.status !== 0) {
      console.error(`git push failed: ${pushRes.stderr || pushRes.stdout}`);
      process.exit(1);
    }
    console.log('Pushed cleanly to origin/main.');
  }

  const urls = getGitHubUrls(repoRoot);
  console.log('');
  console.log(`Published ${meta.id} (${meta.topic})`);
  console.log(`- Blind Start (CHALLENGE.md): ${urls.repoUrl}/blob/main/${sessionCheck.relDir}/CHALLENGE.md`);
  console.log(`- Interactive Visualizer:     ${urls.pagesUrl}/${sessionCheck.relDir}/explainer/`);
  console.log(`- Deep Guide (README.md):     ${urls.repoUrl}/tree/main/${sessionCheck.relDir}`);
  console.log(`- Studio Portal:              ${urls.pagesUrl}/`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
