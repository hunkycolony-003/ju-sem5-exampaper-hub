# Study features

GitHub Pages serves this directory directly. Run `python3 -m http.server` locally and use localhost to test service workers. Run `node --test` from the repository root for the exam rules and library checks.

## Adding a paper

Keep question IDs stable because progress and bookmarks use them. Update the archive index and search data, add the IDs to the subject's groups in `data/topic-groups.json`, and give new groups a label in `topic-names.js`. Run `python3 offline-files.py` after adding figures or papers. Commit the updated offline list. Readers with an offline copy can choose Update download.

Readiness counts mastered subpart marks on the best valid route through each choice. It excludes marks for presentation. Mock exams select complete numbered questions with matching part, number, answer quotas and marks. The mock URL stores the template and shuffle seed. Progress belongs to the original questions.

## Local assets

The checked-in vendor files let the reader work without a CDN. They include KaTeX 0.16.11 with auto-render and WOFF2 fonts, Lucide 1.90.0, Marked 18.4.1, highlight.js 11.8.0 and Fontsource variable Latin fonts. Their licenses are in vendor.

When adding new Tailwind classes, rebuild vendor/utilities.css with Tailwind 3.4.19 and @tailwindcss/typography 0.5.20. Use index.html and study.js as content inputs, the typography plugin, default theme and the base, components and utilities directives. Custom styling is in study.css.

Offline downloads use a separate cache per repository and download. The active cache changes only after the download succeeds. Backups contain only confidence labels, saved IDs and recent IDs. No credentials are exported.
