# Exam hub skills

Each directory is an independent Codex skill. Read the relevant `SKILL.md` directly when working in this checkout, or install it for use in other chats.

| Skill | Example request |
|---|---|
| [latex-diagrams](latex-diagrams/SKILL.md) | Use `$latex-diagrams` to redraw this control diagram and verify the feedback signs. |
| [ju-paper-update](ju-paper-update/SKILL.md) | Use `$ju-paper-update` to add this paper, check topic coverage and refresh AGENTS.md. |
| [ju-vault-qa](ju-vault-qa/SKILL.md) | Use `$ju-vault-qa` to test the new choice rules and offline figures. |

## Install in Codex

Ask Codex to install the desired folders from this repository using `$skill-installer`, or run the following with the bundled Codex installer and Python 3. Omit any paths you already have or do not need. The installer stops at an existing destination.

```sh
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/skill-installer/scripts/install-skill-from-github.py" \
  --repo hunkycolony-003/ju-sem5-exampaper-hub \
  --path skills/latex-diagrams skills/ju-paper-update skills/ju-vault-qa
```

For a local install, copy the desired skill directory, including its contents, into `$CODEX_HOME/skills/` (default `~/.codex/skills/`). Check for existing versions first. Use the skill name on your next turn. Installed copies do not automatically follow Git updates.

## Requirements

The diagram preview uses Tectonic or pdfLaTeX, with Poppler for PNG previews. The hub’s figure rebuild scripts use Tectonic and Poppler. The archive helper uses Node.js with no npm dependencies. Run it from the hub checkout. Python 3 runs the archive builder, offline list generator and local HTTP server. Browser checks require a browser.
