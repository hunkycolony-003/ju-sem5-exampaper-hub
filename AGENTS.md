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

**Latest handoff · 2026-12-21** — Completed full 5-paper `pspd` audit (`2023`–`2026`) against source PDFs and worked solutions and fixed all 6 findings: redrew `sol_2025_p2_4b_short_line_phasor.png` (aligned $I_R R \parallel I_R$ and $j I_R X_L \perp I_R$ with coil symbol) and `sol_2024_p2_7b_zero_reg_phasor.png` (added the requested zero-regulation leading-PF voltage phasor diagram alongside capacitor current compensation) via `figures/pspd/solutions_phasors.tex` (with `?v=2` cache-bust in `renderSolution` and `sw.js` refresh), fixed transposition-averaging consistency in `pspd-2024-p2-2a`, added explicit $\text{cm}\to\text{m}$ unit conversion in `pspd-2024s-p2-3`, corrected `pspd-2024s-p2-8` intermediate $I_s$ rectangular rounding, and added an opening EMI definition + consistent telephone-wire labels ($p_1, p_2$) in `pspd-2026-p2-3a`. Rebuilt `data/*.json`, updated `offline-files.json`, and verified with `node --test` and local browser checks (`http://127.0.0.1:8141/`). Known source gaps remain below.

## Repository skills

Read just the matching `SKILL.md` in this checkout, even if a local installation is older. [Installation instructions](skills/README.md) cover individual or combined installs.

- [latex-diagrams](skills/latex-diagrams/SKILL.md) — editable TikZ drawings, circuits, phasors and preview helper.
- [ju-paper-update](skills/ju-paper-update/SKILL.md) — paper transcription, solutions, topic membership and archive status.
- [ju-vault-qa](skills/ju-vault-qa/SKILL.md) — targeted browser, progress, cache and offline checks.

## Archive snapshot

<!-- archive:start -->
**39 paper entries** (38 exams, 1 annotated).
**864/864 indexed rows** have solution content. Each belongs to one of **319 topic groups**.
Question images have **17 references across 16 paths**.

| ID | Subject | Papers (S = supplementary) | Indexed rows | Figure paths |
|---|---|---|---:|---:|
| pspd | Power System Planning & Design | 2023, 2024, 2024S, 2025, 2026 | 140 | 5 |
| ispm | Introduction to Statistical and Probabilistic Methods | 2022, 2023, 2023S, 2024, 2024S, 2025, 2026, 2027 | 181 | 0 |
| em3 | Electrical Machine - III | 2023, 2024, 2024S, 2025, 2026, 2027 | 146 | 0 |
| lcs | Linear Control System | 2023, 2024, 2024S, 2025, 2026, 2027 | 124 | 10 |
| pe | Power Electronics | 2022, 2023, 2024, 2024S, 2025, 2026, 2027 | 134 | 0 |
| plm | Prog. Logic & Microcontroller | 2023, 2023 (Solved), 2024, 2024S, 2025, 2026, 2027 | 139 | 1 |
<!-- archive:end -->

Solution presence does not establish answer accuracy.

- `plm-2023-solved` is the same exam in legacy `data/paper_2023.json` format (14 additional entries, `parts[].questions[]`). Preserve its IDs, links and separate progress. Exclude this duplicate from frequency totals. `setupStudy` indexes it separately.
- Known source limits live in `sharedNote` and `headerNote`. PE 2022 covers only Part I (scan headed Part II), 2023 only Part II (scan headed Part I), and 2024 has a conflicting heading. PLM 2026 Part II Q2(a) is excluded by syllabus. Preserve ISPM reference tables, ambiguities and exclusions. Never invent missing content.
- The archive starts at 2022. Preserve printed year labels including 2027. When extending the range, check the title and archive strings, `boot` filters, and `MIN_YEAR` in the builder.

## Go straight to the relevant code

| Task | Entry points |
|---|---|
| Navigation, previews, search | `index.html` → `boot`, `computeHash`, `applyRouteFromHash`, `openSubject`, `openListDrawer`, `renderHome`, `renderSubjectChrome`, `renderSubjectView`, `renderPaperShellAndContent`, `renderPaperToolbar`, `slotRoleBadge`, `renderComparison`, `runQuestionSearch` |
| Paper, drawer, math, media | `index.html` → `normalizePaper`, `renderExamPaper`, `openDrawer`, `renderRichContent`, `renderSolution`, `runKatex`, `renderMediaHtml`. Preserve sanitization, math delimiters and keyboard focus. |
| Counting, choices, marks | `progress.js` → `numberedQuestions`, `examSections`, `answerRoutes`, `slotScore`, `examProgress`, `slotMarks`, `readiness`. UI counters and shared toggles in `index.html` → `updateSummaryCounters`, `setQuestionStatus`, `bindStatusToggles`. |
| Topics, analytics, backup | `study.js` → `setupStudy`, `renderStudy`, `renderTopicQuestionList`, `analyticsView`, `drawerStudy`, `exportStudy`, `importStudy`. Repeat labels in `progress.js` → `topicTags`. |
| Appearance | Base styles and markup in `index.html`, study UI and night overrides in `study.css`. Tailwind classes are precompiled in `vendor/utilities.css`. Prefer existing utilities or small scoped CSS. Rebuild if introducing missing utilities. |
| Offline and install | `manifest.webmanifest`, `offline.js` (opt-in download), `offline-files.py` → `offline-files.json`, `sw.js` (network first, cached fallback). Preserve repository scope and successful-download-before-switch behavior. |

For a single question, select only the fields you need. This example omits the full solution.

```sh
node -e "const p=require('./data/papers/pspd/2025.json'); const q=p.parts.flatMap(x=>x.rows).find(x=>x.questionId==='pspd-2025-p2-2b'); console.log(q.qNum,q.marks,q.textLatex,q.images)"
```

## Preserve these decisions

- The F1 bookmark header uses `.vault-bar` and `--vault-height` in `study.css`. Below 640px the search icon expands the same field used by keyboard shortcuts. Keep `icon.svg` and the manifest PNGs in sync. PNGs use the light ribbon centred at 75% canvas width over #f0e9de. Include new paths in `offline-files.py`.
- Keep the mobile UI simple. Unified `.sheet--subject` header (`.switcher` custom subject dropdown without a top-left back arrow, aligned `.exam-filter`, four `.mode-tabs`: Papers, By question, By topic, Analytics; no Revision or Mock exam modes). Include 1-click paper switching (`#paper-toolbar`) inside Paper view and a compact 1-line `← All topics` + `#topic-jump` bar (`.topic-nav-bar`) inside By topic detail views, with `.sheet--syllabus` and `.part-segments` for the By topic index. Keep backup, dark mode and offline tools in Settings. DeepSeek was removed. The two legacy storage removals are intentional. No custom print feature requested.
- White stacks, year covers and exam sheets in both themes. Eigengrau dark UI (#16161D body and header, #2f2f2f panels). Question figures sit flush with the page, with no box. Preserve blend behavior on Mastered and Review tints and legibility in dark drawers.
- Store each row’s confidence independently. Count a complete numbered answer once per part. Require all shared subparts and one valid OR branch. Never mix incomplete alternatives. Enforce compulsory questions, independent choice pairs, section quotas and nested “any N” groups. Mastered beats Review. Review counts as attempted. Readiness estimates mastered subpart marks along valid choices and excludes presentation marks. Keep the distinction between these two calculations.
- Analytics uses `examPatterns` in `progress.js`. Count each available part/number once per paper, including OR options. For gains, simulate mastering one topic at a time with `readiness` and divide the additional marks by all filtered papers, including zero gains. Never add the bars together. Keep annotated copies excluded.
- Compare by **part and number**, showing clean `Q#` slots, exam role badges (`Compulsory`, `Choice`, `Optional`), and status pills inside "By question". Group "By topic" into Part I / Part II syllabus modules (`topicThemes` in `topic-names.js`), opening solutions in-place in both views. Topic tags count papers covering a similar topic, not exact wording. Regular and supplementary papers count separately.
- Stable paper and question IDs protect deep links, bookmarks, history, topic groups and backups. Storage keys are `ju_sem5_confidence_<paperId>` (legacy `ju_sem5_confidence_2023`), `ju_saved`, `ju_recent`, `ju_night` and `ju_ee_seen_study_update_v1`. Keep the one-time welcome dismissed across routine releases. Backup format `ju-ee-1` merges validated marks, saved IDs and recent IDs. Test in a fresh browser context without clearing user storage.

## Content workflow

1. Use `data/index.json` for paper paths, years, exam type and `sourcePdf`. Canonical data is `data/papers/<id>/<year>[s].json`. In the original workspace, numbered subject directories one level up follow the table order. Look only in the matching subject for the named PDF and `notes/`. Verify the page visually when handwriting, signs or OCR matter.
2. Follow a nearby paper’s schema. Retain printed `partLabel`, instructions, `group` / `or` / `question` row order, `qNum`, marks, units, CO, `textLatex`, figures and note references. Keep worked solutions separate from the printed question. Escape LaTeX backslashes in JSON. Verify cited note pages and calculations. Do not silently correct a printed ambiguity.
3. For paper changes, run `python3 data/rebuild_db.py` from the repo root. **It rewrites all paper JSON** and regenerates `data/index.json`, `data/questions.json` (search without solutions) and `data/images.json`. Check the diff for unrelated changes, renamed IDs, timestamps and dimensions. Pillow supplies raster dimensions. Skip this rewrite for UI-only changes.
4. Maintain `data/topic-groups.json` by stable question ID and `topic-names.js` by matching subject/group key. The builder does not curate topics. Check each indexed ID occurs exactly once under its own subject. Verify old and new repeat counts and Analytics.
5. Run `python3 offline-files.py` when paths change. Add new app dependencies to its explicit list as needed. Check the generated diff and commit it with the assets.

- LCS 2025 is complete. The original subject PDF skips pages 4–5. Use the first six pages of the supplied `5 th sem 2025.pdf` for verification. The existing modal-matrix alternative retains `lcs-2025-p2-q4`. The preceding transfer question uses `lcs-2025-p2-q4-transfer`. Q1a is common to both Q1b options.
- **LCS & PSPD solution formatting & citations:** Start solutions directly with the answer/derivation (avoid redundant top summary banners unless introducing a standalone table or figure), and store all lecture-note citations in structured `note_ref` / `note_refs` fields (`{ pdf_file, pages, section }`) rather than inline `*(Ref: ...)*` or `*Course notes · ...*` prose lines so `#drawer-note-section-card` renders the clean `Lecture notes` footer card consistently across subjects (`ispm`, `em3`, `pe`, `plm`, `pspd`, `lcs`). Cite actual **PDF paths and page numbers** under `notes/` (`SS Part A` has 140 PDF pages / 280 slides; `SS Sample Problems 2022` has 23 PDF pages; `MM Ch. 3 Nyquist Stability Part II` has 9 PDF pages; `MDM/POWER SYSTEM PLANNING AND DESIGN_students.pdf`, `MDM/CABLES.pdf`, `MDM/CONDUCTORS and INSULATORS.pdf`, `MDM/planning and design 3.pdf`, `SN/PSPD SN.pdf`, `SN/Notes 1–9.pdf`). Always leave blank lines before/after standalone `$$...$$` blocks so `solutionMarkdown` claims `\\` and `_` before `marked`, use `$...$` inside Markdown tables, avoid outer `*...*` wrapping inline math containing `*` (such as `$I_s^*$`), avoid `\dddot` in KaTeX (use `y^{(3)}`), and keep prose labels free of backtick code pills.

## Diagram workflow

All current embedded question scans have been redrawn. One LCS figure serves both alternatives. Keep already-clean figures and solution artwork unless the task concerns them.

- LCS 2025 solution diagrams are in `figures/lcs/2025.tex`. Run `sh figures/lcs/render.sh` for the signal flow graph, Nyquist, root locus and Bode plots. The printed Part I Q6 has Kv = 1.
- **Power Electronics** has 58 solution PNGs, 37 note extracts, four class board frames and 17 teaching sketches. Prefer the matching note figure. Label each PDF caption “From notes” or “Redrawn using notes” with the actual PDF page. Match switch numbers, load type, axes and firing angle to the answer. SR p. 14 pairs S1/S2 and S3/S4 diagonally. For 2024 supplementary Q2(b) distinguish the printed 220° from the calculated 197.44°.
- Source PDFs are under `../5. Power Electronics/notes/`. SR Power Electronics means `SR_Power Electronics.pdf`, SR part 2 means `SR NOTES POWER ELECTRONICS 2nd part.pdf`, Shivani means `PowElectronics Part1 Shivani.pdf`. Also check `NM Notes.pdf` and `AKT/Akt ch-*.pdf`. Run `sh figures/pe/extract.sh` for the six PDF crops. Existing extracts are stored as PNGs. Run `sh figures/pe/render.sh` for all teaching sketches. Each picture in `figures/pe/solutions.tex` has one filename comment in page order. Keep the caption and alt text in the paper JSON in sync.
- For YouTube frames, use “Class board” and link the lecture and timestamp. Run `sh figures/pe/lecture-frames.sh <recording-directory>` with the three named 1280×682 recordings. Keep the A–D switching transient equations separate from the ideal load equations on SR p. 11. Preserve the source links in all repeated answers.
- PE answer images are versioned in `renderSolution` (currently v6). Update `offline-files.json` with `python3 offline-files.py` when paths change. Change `sw.js` on artwork updates so existing installations fetch both HTML entry points, PE JSON and PNGs together. Run `node --test` for caption and offline checks.
- `data/images.json` contains older scan dimensions. Inspect the actual PNG for current size.
- Editable TikZ in `figures/pspd/questions.tex`, `figures/pspd/solutions_insulators.tex`, `figures/pspd/solutions_phasors.tex` and `figures/lcs-plm/questions.tex`. Run the matching `sh figures/pspd/render.sh` or `sh figures/lcs-plm/render.sh` with Tectonic and Poppler (or `pdflatex` + PyMuPDF for `solutions_insulators.tex` / `solutions_phasors.tex`). Check page-to-file mapping before reordering. Scripts overwrite the mapped PNGs.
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
- Smoke routes as needed: `#/em3/compare/2-9/all` for choices, `#/ispm/analytics/-/all` for patterns and gains, `#/revision/review` for saved work, `#/pspd/pspd-2025/pspd-2025-p2-2b` for a diagram. Check mobile (~360 px) and laptop (~1366 px), light/dark, no page overflow, Back/Escape and reload persistence. For offline changes, download in Settings, disconnect, reload and open a solution with math and figures.
- When publishing is in scope, review staged files, push the intended commit to `origin/main` and verify the deployed page and changed assets after Pages updates. Distinguish local tests from live verification. Avoid committing scratch renders, PDFs, OCR caches or personal data.
