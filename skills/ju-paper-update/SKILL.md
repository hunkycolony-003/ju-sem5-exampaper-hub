---
name: ju-paper-update
description: Add or correct JU EE Semester 5 papers, worked solutions, topic memberships and archive progress. Use for question-bank data changes or checking archive counts.
---

# Update the JU EE exam archive

Work from the checkout root containing `data/rebuild_db.py`. Read the current `AGENTS.md` content workflow and the relevant subject row. Use the repository copy of the helper if the installed skill is older.

## Locate and transcribe

- In `data/index.json`, find the subject and exam type. Check the printed reference, year, part and page sequence against the source. Separate regular and supplementary sittings. Check for duplicate scans before adding a paper.
- Inspect the target pages and one adjacent subject paper. Extract just the relevant row when correcting a question. Preserve printed spelling, alternatives, group instructions, tables, marks, symbols and figures. Record missing pages or unresolved readings in `sharedNote`.
- Keep stable IDs on edits. For new rows, use distinct IDs even for repeated printed numbers. Preserve the sequence of `group`, `question` and `or` rows. Check where the OR starts and ends, especially when one subpart is common.
- Derive solutions separately. Check signs, units, assumptions and final results. Cite only notes actually consulted. Preserve clean artwork. For a scan redraw, compare with the original before replacing question assets.

## Integrate and verify

1. Inspect pending changes before running `python3 data/rebuild_db.py`. It rewrites source JSON as well as the indexes. Review ID changes, image references, solution flags and unrelated diffs.
2. Assign each new indexed ID to one group in its subject in `data/topic-groups.json`. Match the underlying question type independently of its printed number. Add missing display labels to `topic-names.js`. Preserve the separate PLM annotated edition.
3. Run `python3 offline-files.py` when paths change. For replaced figures, check versioning in the renderer and worker migration.
4. Run `node skills/ju-paper-update/scripts/archive-status.cjs --write` in the checkout. The script also supports `--check` or no argument for a read-only summary. It reads the current working directory and only writes between the archive markers in `AGENTS.md`. If installed separately, invoke the script by its full path from the checkout.
5. Run `node --test`. Open the changed paper, a question deep link and its topic. Compare choice totals with printed instructions and inspect math, solution and figures.
6. Update the human-written handoff and any affected instructions in `AGENTS.md` with the same change. State gaps plainly. Never treat a solution count as a correctness check.
