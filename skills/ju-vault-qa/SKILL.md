---
name: ju-vault-qa
description: Verify changes to the JU EE paper hub, especially choice-aware progress, mobile layout, study navigation, cached diagrams and offline behavior. Use for regression checks or release verification.
---

# Check JU EE Vault changes

From the repository root, read the affected section of `AGENTS.md` and inspect the diff. Run `node --test` and serve the checkout with `python3 -m http.server 8141 --bind 127.0.0.1` or another free port. Use an isolated browser profile. Pick the checks below that exercise the change.

## Behavior checks

- **Choices** — Open `#/em3/em3-2027`. Mark both sides of Q1. Expect one complete answer. In Part II Q6, three marked subparts are insufficient and the fourth completes one answer. Verify mixed Review and Mastered states, then reload.
- **Nested choices** — In `#/ispm/ispm-2027` Part I Q2, complete both halves of one option and one half each of the other two. The answer is incomplete until a second whole option is done. Check the readiness estimate separately from complete answer counts.
- **Quotas** — In PSPD 2026 Part I, six completed Group A questions give four credits and cannot fill Group B. In PE 2026 Part I, optional questions cannot substitute for Q3.
- **Navigation** — Start at `#/em3/compare/2-9/all`, filter Regular, open a solution and go Back. Check part, number and filter. In Analytics, check a repeat opens the correct question comparison and a gain bar opens its topic. Both must keep the exam filter. Check a similar-question link opens its source.
- **Personal data** — Save a question, mark Review and find it under Revision. Export and merge in a second test profile. Check invalid input leaves existing data intact. Dismiss the welcome once and reload.

## Visual and offline checks

Inspect affected pages at about 360 and 1366 CSS pixels. Check text, focus, keyboard dismissal, overflow and both themes. For diagrams, inspect the paper and solution drawer. Compare labels with the source and check that marked rows have no white rectangle around the figure.

For offline work use localhost or HTTPS. Download via Settings, wait for completion, go offline and reload. Open a second paper with math and figures. For replaced assets also test an old download reconnecting, receiving the new service worker and going offline again. Compare actual image bytes or dimensions with the checkout. A new page URL alone cannot confirm updated cached assets.

Stop the local server you started. Report routes, widths, outcomes and untested cases. When a release is requested, check the deployed files after the build propagates. For repository edits include the required AGENTS.md handoff in the same change.
