# JU EE Semester 5 Exam Paper Hub

## Start here

- Work from the Git checkout containing this file. If the workspace opens one level up, run `cd ju-sem5-exampaper-hub`. Check `git status -sb` and `git log -1 --oneline`. Preserve unrelated edits.
- [Live site](https://hunkycolony-003.github.io/ju-sem5-exampaper-hub/) runs directly from the [repository](https://github.com/hunkycolony-003/ju-sem5-exampaper-hub) root on `main` via GitHub Pages. Keep `.nojekyll`, relative paths, hash routing and static hosting. No server app, accounts, remote AI or paid APIs. No install or build for normal edits.
- **Use the task map below first.** Search for a function or question ID and read just that section. Avoid dumping minified vendor files, large one-line solutions, the flat JSON database or whole PDF collections.
- `qbank_progress.md` is historical. Its pending lists, absolute paths, scripts and delegation instructions are obsolete. [STUDY.md](STUDY.md) has dependency versions and CSS build notes. In the original workspace, sibling `db/`, `Question Bank/`, ZIPs and the standalone HTML vault are separate copies. Edit this repository for the live site.

## Required for every change

**Update this file as part of every repository change, without waiting for a reminder.** This includes new or corrected papers, figures, features, fixes, scripts, skills and documentation. Read-only questions and checks need no edit.

1. Replace the **Latest handoff** below with the date, what changed, checks actually run and any unresolved work. Keep it short. Preserve still-open issues in the relevant section. Use Git history for past releases.
2. Update every affected section in place, including source gaps, task map, rules, workflows and links. When papers, answers, topics or figures change, run `node skills/ju-paper-update/scripts/archive-status.cjs --write` after updating the data. This regenerates only the marked block. Verify the rows against the changed sources.
3. Before finishing, run `node --test` and review the AGENTS.md diff with the change. Include this file in the same commit or handoff. The automated check covers the snapshot. The agent is responsible for updating the prose. Report any checks that could not run.

**Latest handoff · 2026-12-12** — Replaced 37 of 46 PE solution figures directly with cropped/extracted diagrams from the official lecture notes (`22` Part 1 + `15` Part 2, including new `p2_fw_bridge_rectifier.png` for `pe-2024s-p2-1`), and marked the **9 remaining generated PE figures** (`12` question entries) with `**[Generated diagram — pending review]**` and `note_ref.diagram_status = "generated-pending-review"` for follow-up review (listed under Diagram workflow). Updated captions, bumped `?v=4` cache-busting for all `data/assets/pe/solutions/*.png` in `index.html` and `sw.js`, regenerated `offline-files.json`, rebuilt via `data/rebuild_db.py` + `archive-status.cjs --write`, and verified with `node --test`, `archive-status.cjs --check`, and live browser checks. Known source gaps remain below.

## Repository skills

Read just the matching `SKILL.md` in this checkout, even if a local installation is older. [Installation instructions](skills/README.md) cover individual or combined installs.

- [latex-diagrams](skills/latex-diagrams/SKILL.md) — editable TikZ drawings, circuits, phasors and preview helper.
- [ju-paper-update](skills/ju-paper-update/SKILL.md) — paper transcription, solutions, topic membership and archive status.
- [ju-vault-qa](skills/ju-vault-qa/SKILL.md) — targeted browser, progress, cache and offline checks.

## Archive snapshot

<!-- archive:start -->
**37 paper entries** (36 exams, 1 annotated).
**816/816 indexed rows** have solution content. Each belongs to one of **318 topic groups**.
Question images have **14 references across 13 paths**.

| ID | Subject | Papers (S = supplementary) | Indexed rows | Figure paths |
|---|---|---|---:|---:|
| pspd | Power System Planning & Design | 2023, 2024, 2024S, 2025, 2026 | 140 | 5 |
| ispm | Introduction to Statistical and Probabilistic Methods | 2022, 2023, 2023S, 2024, 2024S, 2025, 2026, 2027 | 181 | 0 |
| em3 | Electrical Machine - III | 2023, 2024, 2024S, 2025, 2026, 2027 | 146 | 0 |
| lcs | Linear Control System | 2023, 2024, 2024S, 2025, 2026 | 98 | 7 |
| pe | Power Electronics | 2022, 2023, 2024, 2024S, 2025, 2026 | 112 | 0 |
| plm | Prog. Logic & Microcontroller | 2023, 2023 (Solved), 2024, 2024S, 2025, 2026, 2027 | 139 | 1 |
<!-- archive:end -->

Solution presence does not establish answer accuracy.

- `plm-2023-solved` is the same exam in legacy `data/paper_2023.json` format (14 additional entries, `parts[].questions[]`). Preserve its IDs, links and separate progress. Exclude this duplicate from frequency totals. `setupStudy` indexes it separately.
- Known source limits live in `sharedNote`. LCS 2025 lacks printed pages 4–5. PE 2022 has only Part II, 2023 only Part I, and 2024 has a conflicting heading. PLM 2026 Part II Q2(a) is excluded by syllabus. Preserve ISPM reference tables, ambiguities and exclusions. Never invent missing content.
- The archive starts at 2022. Preserve printed year labels including 2027. When extending the range, check the title/header strings, `boot` filters, and `MIN_YEAR` in the builder.

## Go straight to the relevant code

| Task | Entry points |
|---|---|
| Navigation, previews, search | `index.html` → `boot`, `computeHash`, `applyRouteFromHash`, `openSubject`, `openListDrawer`, `renderHome`, `renderSubjectChrome`, `renderSubjectView`, `renderPaperShellAndContent`, `renderPaperToolbar`, `slotRoleBadge`, `renderComparison`, `runQuestionSearch` |
| Paper, drawer, math, media | `index.html` → `normalizePaper`, `renderExamPaper`, `openDrawer`, `renderRichContent`, `renderSolution`, `runKatex`, `renderMediaHtml`. Preserve sanitization, math delimiters and keyboard focus. |
| Counting, choices, marks | `progress.js` → `numberedQuestions`, `examSections`, `answerRoutes`, `slotScore`, `examProgress`, `slotMarks`, `readiness`. UI counters and shared toggles in `index.html` → `updateSummaryCounters`, `setQuestionStatus`, `bindStatusToggles`. |
| Topics, heatmap, backup | `study.js` → `setupStudy`, `renderStudy`, `renderTopicQuestionList`, `analyticsView`, `drawerStudy`, `exportStudy`, `importStudy`. Repeat labels in `progress.js` → `topicTags`. |
| Appearance | Base styles and markup in `index.html`, study UI and night overrides in `study.css`. Tailwind classes are precompiled in `vendor/utilities.css`. Prefer existing utilities or small scoped CSS. Rebuild if introducing missing utilities. |
| Offline and install | `manifest.webmanifest`, `offline.js` (opt-in download), `offline-files.py` → `offline-files.json`, `sw.js` (network first, cached fallback). Preserve repository scope and successful-download-before-switch behavior. |

For a single question, select only the fields you need. This example omits the full solution.

```sh
node -e "const p=require('./data/papers/pspd/2025.json'); const q=p.parts.flatMap(x=>x.rows).find(x=>x.questionId==='pspd-2025-p2-2b'); console.log(q.qNum,q.marks,q.textLatex,q.images)"
```

## Preserve these decisions

- Keep the mobile UI simple. Unified `.sheet--subject` header (`.switcher` custom subject dropdown without a top-left back arrow, aligned `.exam-filter`, four `.mode-tabs`: Papers, By question, By topic, Analytics; no Revision or Mock exam modes). Include 1-click paper switching (`#paper-toolbar`) inside Paper view and a compact 1-line `← All topics` + `#topic-jump` bar (`.topic-nav-bar`) inside By topic detail views, with `.sheet--syllabus` and `.part-segments` for the By topic index. Keep backup, dark mode and offline tools in Settings. DeepSeek was removed. The two legacy storage removals are intentional. No custom print feature requested.
- White stacks, year covers and exam sheets in both themes. Charcoal dark UI (#212121 body, #171717 header, #2f2f2f panels). Question figures sit flush with the page, with no box. Preserve blend behavior on Mastered and Review tints and legibility in dark drawers.
- Store each row’s confidence independently. Count a complete numbered answer once per part. Require all shared subparts and one valid OR branch. Never mix incomplete alternatives. Enforce compulsory questions, independent choice pairs, section quotas and nested “any N” groups. Mastered beats Review. Review counts as attempted. Readiness estimates mastered subpart marks along valid choices and excludes presentation marks. Keep the distinction between these two calculations.
- Compare by **part and number**, showing clean `Q#` slots, exam role badges (`Compulsory`, `Choice`, `Optional`), and status pills inside "By question". Group "By topic" into Part I / Part II syllabus modules (`topicThemes` in `topic-names.js`), opening solutions in-place in both views. Topic tags count papers covering a similar topic, not exact wording. Regular and supplementary papers count separately.
- Stable paper and question IDs protect deep links, bookmarks, history, topic groups and backups. Storage keys are `ju_sem5_confidence_<paperId>` (legacy `ju_sem5_confidence_2023`), `ju_saved`, `ju_recent`, `ju_night` and `ju_ee_seen_study_update_v1`. Keep the one-time welcome dismissed across routine releases. Backup format `ju-ee-1` merges validated marks, saved IDs and recent IDs. Test in a fresh browser context without clearing user storage.

## Content workflow

1. Use `data/index.json` for paper paths, years, exam type and `sourcePdf`. Canonical data is `data/papers/<id>/<year>[s].json`. In the original workspace, numbered subject directories one level up follow the table order. Look only in the matching subject for the named PDF and `notes/`. Verify the page visually when handwriting, signs or OCR matter.
2. Follow a nearby paper’s schema. Retain printed `partLabel`, instructions, `group` / `or` / `question` row order, `qNum`, marks, units, CO, `textLatex`, figures and note references. Keep worked solutions separate from the printed question. Escape LaTeX backslashes in JSON. Verify cited note pages and calculations. Do not silently correct a printed ambiguity.
3. For paper changes, run `python3 data/rebuild_db.py` from the repo root. **It rewrites all paper JSON** and regenerates `data/index.json`, `data/questions.json` (search without solutions) and `data/images.json`. Check the diff for unrelated changes, renamed IDs, timestamps and dimensions. Pillow supplies raster dimensions. Skip this rewrite for UI-only changes.
4. Maintain `data/topic-groups.json` by stable question ID and `topic-names.js` by matching subject/group key. The builder does not curate topics. Check each indexed ID occurs exactly once under its own subject. Verify old and new repeat counts and the heatmap.
5. Run `python3 offline-files.py` when paths change. Add new app dependencies to its explicit list as needed. Check the generated diff and commit it with the assets.

## Diagram workflow

All current embedded question scans have been redrawn. One LCS figure serves both alternatives. Keep already-clean figures and solution artwork unless the task concerns them.

- **Pending PE generated-diagram review (9 files across 12 questions, marked in-page with `[Generated diagram — pending review]`):**
  - `data/assets/pe/solutions/p1_mosfet_soa.png` (`pe-2025-p1-4c`)
  - `data/assets/pe/solutions/p1_power_losses_switch.png` (`pe-2022-p1-5b`, `pe-2024-p1-5b`, `pe-2024s-p1-5b`)
  - `data/assets/pe/solutions/p2_hw_r_fwd.png` (`pe-2023-p1-1a`)
  - `data/assets/pe/solutions/p2_fw_bridge_iso_rectifier.png` (`pe-2026-p2-1`)
  - `data/assets/pe/solutions/p2_fw_diode_rl_fwd.png` (`pe-2023-p1-1b`)
  - `data/assets/pe/solutions/p2_fw_controlled_rl_fwd.png` (`pe-2024-p2-5ii`)
  - `data/assets/pe/solutions/p2_semi_converter_r.png` (`pe-2025-p2-5ii`, `pe-2026-p2-2b`)
  - `data/assets/pe/solutions/p2_three_phase_hw_scr_alpha60.png` (`pe-2023-p1-2`)
  - `data/assets/pe/solutions/p2_three_phase_fw_controlled_alpha45.png` (`pe-2023-p1-4`)

- `data/images.json` contains older scan dimensions. Inspect the actual PNG for current size.
- Editable TikZ in `figures/pspd/questions.tex` and `figures/lcs-plm/questions.tex`. Run the matching `sh figures/pspd/render.sh` or `sh figures/lcs-plm/render.sh` with Tectonic and Poppler. Check page-to-file mapping before reordering. Scripts overwrite the mapped PNGs.
- Question assets live in `data/assets/<subject>/<paperId>/`. Solution illustrations live in `data/assets/<subject>/solutions/`. Preserve printed labels, signs, arrow directions, geometry, time transitions and figure numbers. Omit handwritten work. Compare the render against the scan at reading size.
- Replacing a PNG at an existing path can leave stale copies. Bump the figure query version in `renderMediaHtml` and update the worker’s figure refresh logic in `sw.js` so installed workers upgrade. Extend both path matchers for new subjects. Test a stale offline library as well as a fresh load.

## Verify and hand off

Run only checks relevant to the change. Typical commands from the repository root are

```sh
git diff --stat
git diff --check
node --test
python3 -m http.server 8141 --bind 127.0.0.1
```

- Use HTTP at `http://127.0.0.1:8141/`. `tests/progress.test.cjs` exercises real papers, choices, marks and asset paths. It extracts `normalizePaper` from the HTML, so update that harness if moving the function. Browser checks are separate.
- Smoke routes as needed: `#/em3/compare/2-9/all` for choices, `#/ispm/analytics/-/all` for heatmaps, `#/revision/review` for saved work, `#/pspd/pspd-2025/pspd-2025-p2-2b` for a diagram. Check mobile (~360 px) and laptop (~1366 px), light/dark, no page overflow, Back/Escape and reload persistence. For offline changes, download in Settings, disconnect, reload and open a solution with math and figures.
- When publishing is in scope, review staged files, push the intended commit to `origin/main` and verify the deployed page and changed assets after Pages updates. Distinguish local tests from live verification. Avoid committing scratch renders, PDFs, OCR caches or personal data.
