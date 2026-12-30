#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  escapeHtml,
  getAllCurriculumItems,
  getGitHubUrls,
  getRepoRoot,
  listPublishedSessions,
  loadCurriculum,
  parseCliArgs,
} from './lib/utils.mjs';

function replaceMarkerBlock(source, startMarker, endMarker, innerContent) {
  const startIdx = source.indexOf(startMarker);
  const endIdx = source.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing or malformed markers ${startMarker} .. ${endMarker}`);
  }
  return `${source.slice(0, startIdx + startMarker.length)}\n${innerContent}\n${source.slice(endIdx)}`;
}

function buildReadmeStats(published) {
  const coreSessions = published.filter((p) => p.kind === 'session');
  const p0 = coreSessions.filter((p) => p.meta.tier === 'P0').length;
  const p1 = coreSessions.filter((p) => p.meta.tier === 'P1').length;
  const ext = published.filter((p) => p.kind === 'extension').length;
  const latestDate =
    published.length > 0
      ? published.map((p) => p.meta.date).sort().slice(-1)[0]
      : '_Ready to launch `S01`_';

  return `**Published Sessions:** ${coreSessions.length} / 30 · **Core (\`P0\`):** ${p0} / 25 · **Depth (\`P1\`):** ${p1} / 5 · **Extensions (\`E01\`–\`E06\`):** ${ext} / 6 · **Last Updated:** ${latestDate}`;
}

function buildReadmeIndex(published, urls) {
  const header = [
    '| ID | Phase | Tier | Session | Live Visualizer | Studio Links |',
    '| :---: | :---: | :---: | :--- | :---: | :--- |',
  ];

  if (published.length === 0) {
    header.push(
      '| — | — | — | _No sessions published yet. Message **Senior BE Studio** bot with `"Build S01"` to start!_ | — | — |',
    );
    return header.join('\n');
  }

  for (const item of published) {
    const m = item.meta;
    const phaseCell = m.kind === 'extension' ? 'EXT' : `P${m.phase}`;
    const vizUrl = `${urls.pagesUrl}/${item.relDir}/explainer/`;
    const challengeLink = `[Blind Challenge](${item.relDir}/CHALLENGE.md)`;
    const guideLink = `[Guide](${item.relDir}/README.md)`;
    const logLink = `[Decision Log](${item.relDir}/DECISION_LOG.md)`;
    header.push(
      `| **${m.id}** | ${phaseCell} | \`${m.tier}\` | ${m.topic} | [▶ Launch](${vizUrl}) | ${challengeLink} · ${guideLink} · ${logLink} |`,
    );
  }
  return header.join('\n');
}

function buildPortalHtml(curriculum, published, urls) {
  const publishedMap = new Map(published.map((p) => [p.meta.id, p]));
  const allItems = getAllCurriculumItems(curriculum).map((item) => {
    const pub = publishedMap.get(item.id);
    return {
      id: item.id,
      kind: item.kind,
      number: item.number,
      phase: item.phase,
      phaseLabel: item.phaseLabel,
      tier: item.tier,
      slug: item.slug,
      relDir: item.relDir,
      topic: item.topic,
      challenge: item.challenge,
      evidence: item.evidence,
      published: Boolean(pub),
      date: pub ? pub.meta.date : null,
    };
  });

  const corePublished = allItems.filter((i) => i.kind === 'session' && i.published).length;
  const p0Published = allItems.filter((i) => i.tier === 'P0' && i.published).length;
  const p1Published = allItems.filter((i) => i.tier === 'P1' && i.published).length;
  const extPublished = allItems.filter((i) => i.kind === 'extension' && i.published).length;

  const dataJson = JSON.stringify(allItems).replaceAll('<', '\\u003c');
  const urlsJson = JSON.stringify(urls).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Senior BE Studio — QA Harness Scenario Review Queue</title>
  <style>
    :root {
      --bg: #0b1120;
      --surface: #111827;
      --surface-2: #1e293b;
      --border: #334155;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --ok: #22c55e;
      --warn: #f59e0b;
    }
    [data-theme="light"] {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-2: #f1f5f9;
      --border: #cbd5e1;
      --text: #0f172a;
      --muted: #475569;
      --accent: #0284c7;
      --ok: #15803d;
      --warn: #b45309;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 20px;
    }
    .wrap { max-width: 1220px; margin: 0 auto; }
    .head-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    h1 { margin: 0 0 4px; font-size: 1.5rem; }
    .sub { color: var(--muted); font-size: 0.92rem; }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-top: 16px;
    }
    .stat {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
    }
    .stat .val { font-size: 1.35rem; font-weight: 700; color: var(--accent); }
    .stat .lbl { font-size: 0.8rem; color: var(--muted); }
    main { padding: 20px; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      margin-bottom: 16px;
    }
    button, input[type="search"] {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 0.88rem;
    }
    button { cursor: pointer; font-weight: 600; }
    button.active { background: var(--accent); color: #0b1120; border-color: var(--accent); }
    input[type="search"] { flex: 1; min-width: 220px; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
      gap: 14px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .card.published { border-color: var(--accent); }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: var(--surface-2);
      border: 1px solid var(--border);
      margin-right: 4px;
    }
    .badge.live { border-color: var(--ok); color: var(--ok); }
    .card h2 { margin: 0; font-size: 1.03rem; }
    .challenge { font-size: 0.88rem; color: var(--text); }
    .evidence { font-size: 0.82rem; color: var(--muted); }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid var(--border);
    }
    a.btn {
      text-decoration: none;
      padding: 6px 10px;
      border-radius: 8px;
      font-size: 0.82rem;
      font-weight: 600;
      border: 1px solid var(--border);
      color: var(--text);
      background: var(--surface-2);
    }
    a.btn.primary { background: var(--accent); color: #0b1120; border-color: var(--accent); }
    .check-lbl {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 0.8rem;
      color: var(--muted);
      cursor: pointer;
    }
  </style>
</head>
<body>
  <header>
    <div class="wrap">
      <div class="head-row">
        <div>
          <h1>Senior Backend Engineering Studio</h1>
          <div class="sub">30 Stable Sessions (S01–S30) + 6 Extensions (E01–E06) · QA Harness Scenario Review Queue</div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a class="btn" href="${escapeHtml(urls.repoUrl)}" target="_blank" rel="noopener">GitHub Repo</a>
          <button id="exportProgressBtn" type="button">Export Progress JSON</button>
          <button id="themeBtn" type="button">Light / Dark</button>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><div class="val">${corePublished} / 30</div><div class="lbl">Published Sessions</div></div>
        <div class="stat"><div class="val">${p0Published} / 25</div><div class="lbl">Core P0 Published</div></div>
        <div class="stat"><div class="val">${p1Published} / 5</div><div class="lbl">Depth P1 Published</div></div>
        <div class="stat"><div class="val">${extPublished} / 6</div><div class="lbl">Extensions Published</div></div>
        <div class="stat"><div class="val" id="completedCount">0 / 36</div><div class="lbl">Marked Done Locally</div></div>
      </div>
    </div>
  </header>

  <main class="wrap">
    <div class="toolbar">
      <button type="button" class="filter-btn active" data-filter="all">All (36)</button>
      <button type="button" class="filter-btn" data-filter="published">Published Only</button>
      <button type="button" class="filter-btn" data-filter="P0">P0 Core</button>
      <button type="button" class="filter-btn" data-filter="P1">P1 Depth</button>
      <button type="button" class="filter-btn" data-filter="EXT">Extensions</button>
      <button type="button" class="filter-btn" data-filter="phase-1">Phase 1</button>
      <button type="button" class="filter-btn" data-filter="phase-2">Phase 2</button>
      <button type="button" class="filter-btn" data-filter="phase-3">Phase 3</button>
      <button type="button" class="filter-btn" data-filter="phase-4">Phase 4</button>
      <button type="button" class="filter-btn" data-filter="phase-5">Phase 5</button>
      <input id="searchInput" type="search" placeholder="Search topic, challenge, Postgres, RabbitMQ, Redis..." />
    </div>
    <div id="cardsGrid" class="grid"></div>
  </main>

  <script>
    (function () {
      const ITEMS = ${dataJson};
      const URLS = ${urlsJson};
      const PROGRESS_KEY = "be_studio_portal_done_v1";

      let activeFilter = "all";
      let query = "";
      const doneMap = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");

      const grid = document.getElementById("cardsGrid");
      const completedCount = document.getElementById("completedCount");

      function updateCompletedStat() {
        const count = Object.values(doneMap).filter(Boolean).length;
        completedCount.textContent = count + " / " + ITEMS.length;
      }

      function matchesFilter(item) {
        if (activeFilter === "published" && !item.published) return false;
        if (activeFilter === "P0" && item.tier !== "P0") return false;
        if (activeFilter === "P1" && item.tier !== "P1") return false;
        if (activeFilter === "EXT" && item.kind !== "extension") return false;
        if (activeFilter.startsWith("phase-")) {
          const targetPhase = Number(activeFilter.split("-")[1]);
          if (item.phase !== targetPhase) return false;
        }
        if (query) {
          const hay = (item.id + " " + item.topic + " " + item.challenge + " " + item.evidence + " " + item.phaseLabel).toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      }

      function render() {
        updateCompletedStat();
        const filtered = ITEMS.filter(matchesFilter);
        grid.innerHTML = filtered.map(function (item) {
          const challengeUrl = URLS.repoUrl + "/blob/main/" + item.relDir + "/CHALLENGE.md";
          const readmeUrl = URLS.repoUrl + "/tree/main/" + item.relDir;
          const explainerUrl = "./" + item.relDir + "/explainer/";
          const selfRaw = localStorage.getItem("be_self_assess_" + item.id);
          const selfTiers = selfRaw ? Object.values(JSON.parse(selfRaw)).filter(Boolean).length : 0;
          const checked = doneMap[item.id] ? "checked" : "";

          const actionsHtml = item.published
            ? '<a class="btn primary" href="' + challengeUrl + '" target="_blank" rel="noopener">1. Blind Challenge</a>' +
              '<a class="btn" href="' + explainerUrl + '">2. Visualizer</a>' +
              '<a class="btn" href="' + readmeUrl + '" target="_blank" rel="noopener">3. Deep Guide</a>'
            : '<span class="evidence">Not generated yet — ask Senior BE Studio: <code>Build ' + item.id + '</code></span>';

          return (
            '<article class="card' + (item.published ? ' published' : '') + '">' +
              '<div class="card-top">' +
                '<div>' +
                  '<span class="badge">' + item.id + '</span>' +
                  '<span class="badge">' + item.tier + '</span>' +
                  (item.published ? '<span class="badge live">LIVE</span>' : '<span class="badge">PLANNED</span>') +
                  (selfTiers > 0 ? '<span class="badge">Self ' + selfTiers + '/5</span>' : '') +
                '</div>' +
                '<label class="check-lbl"><input type="checkbox" data-done="' + item.id + '" ' + checked + ' /> Done</label>' +
              '</div>' +
              '<div class="evidence">' + item.phaseLabel + '</div>' +
              '<h2>' + item.topic + '</h2>' +
              '<div class="challenge"><strong>Symptom / Task:</strong> ' + item.challenge + '</div>' +
              '<div class="evidence"><strong>Evidence:</strong> ' + item.evidence + '</div>' +
              '<div class="actions">' + actionsHtml + '</div>' +
            '</article>'
          );
        }).join("");

        grid.querySelectorAll("input[data-done]").forEach(function (cb) {
          cb.addEventListener("change", function () {
            doneMap[cb.getAttribute("data-done")] = cb.checked;
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(doneMap));
            updateCompletedStat();
          });
        });
      }

      document.querySelectorAll(".filter-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          activeFilter = btn.getAttribute("data-filter");
          render();
        });
      });

      document.getElementById("searchInput").addEventListener("input", function (ev) {
        query = ev.target.value.trim().toLowerCase();
        render();
      });

      document.getElementById("themeBtn").addEventListener("click", function () {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
      });

      document.getElementById("exportProgressBtn").addEventListener("click", function () {
        const payload = {
          exportedAt: new Date().toISOString(),
          done: doneMap,
          selfAssessments: ITEMS.reduce(function (acc, item) {
            const raw = localStorage.getItem("be_self_assess_" + item.id);
            if (raw) acc[item.id] = JSON.parse(raw);
            return acc;
          }, {})
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "senior-be-studio-progress.json";
        a.click();
      });

      render();
    })();
  </script>
</body>
</html>
`;
}

export function updatePortal(repoRoot = getRepoRoot(), opts = {}) {
  const curriculum = loadCurriculum(repoRoot);
  const published = listPublishedSessions(repoRoot);
  const urls = getGitHubUrls(repoRoot);

  const readmePath = path.join(repoRoot, 'README.md');
  const currentReadme = fs.readFileSync(readmePath, 'utf8');
  let nextReadme = replaceMarkerBlock(
    currentReadme,
    '<!-- BE_STATS_START -->',
    '<!-- BE_STATS_END -->',
    buildReadmeStats(published),
  );
  nextReadme = replaceMarkerBlock(
    nextReadme,
    '<!-- BE_INDEX_START -->',
    '<!-- BE_INDEX_END -->',
    buildReadmeIndex(published, urls),
  );

  const indexPath = path.join(repoRoot, 'index.html');
  const currentIndex = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
  const nextIndex = buildPortalHtml(curriculum, published, urls);

  const drifted = currentReadme !== nextReadme || currentIndex !== nextIndex;

  if (!opts.checkOnly) {
    fs.writeFileSync(readmePath, nextReadme, 'utf8');
    fs.writeFileSync(indexPath, nextIndex, 'utf8');
  }

  return {
    drifted,
    publishedCount: published.length,
    readmeChanged: currentReadme !== nextReadme,
    indexChanged: currentIndex !== nextIndex,
  };
}

function main() {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const repoRoot = getRepoRoot(flags.repo);
  const res = updatePortal(repoRoot, { checkOnly: Boolean(flags.check) });

  if (flags.check) {
    if (res.drifted) {
      console.error('Portal check FAILED: README.md or index.html is out of sync. Run `npm run portal`.');
      process.exit(1);
    }
    console.log(`Portal check PASSED (${res.publishedCount} published session(s) in sync).`);
    return;
  }

  console.log(`Portal updated (${res.publishedCount} published session(s) indexed into README.md and index.html).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
