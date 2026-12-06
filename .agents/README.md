# Agent guidance

The root `AGENTS.md` is the canonical entry point for repository instructions. `CLAUDE.md` points to the same file for Claude-compatible tools.

The `rules/` directory contains detailed, repository-specific guidance:

- `architecture.md` describes the extension entry points and module boundaries.
- `dependencies.md` records the Node and dependency baseline and the update workflow.
- `privacy.md` defines when `privacy-policy.html` must change.
- `testing.md` describes the Vitest setup and browser API mocks.
- `ui.md` describes Tailwind and dark-mode conventions.

These files are repository-local shared guidance. There is no configured external rules or skills repository. Add a verified remote URL to `AGENTS.md` if one is adopted later.
