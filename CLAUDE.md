# CLAUDE.md — ChalkLab (formerly TeachKit)

Instructions for Claude Code working in this repo.

## What this is
ChalkLab (formerly TeachKit) is a browser teaching app for teachers of any subject (built first for a physics and maths teacher who teaches over Google Meet by sharing a Chrome tab, using a **stylus**). Keep the core subject-neutral; subject kits are modules. One app hosts modules (see ARCHITECTURE "ChalkLab shell and modules"): the Board is module 1, Circuits plug into it, Material (books) has its own tab. A live circuit simulator is planned and must run on circuits drawn with the circuit symbol kit.

Read before coding:
- `docs/REQUIREMENTS.md` — approved scope
- `docs/ARCHITECTURE.md` — data model, input policy, Drive plan, **build order** (reviewed by an Opus advisor; follow it)
- `docs/HANDOFF.md` — current status and next steps

## Hard rules
- Plain HTML, CSS, JavaScript ES modules. **No build step, no bundler, no framework.** Vendor any library (e.g. KaTeX) into `vendor/`; no CDNs at runtime.
- Keep core module-agnostic: modules register tools and object types (`render`, `bounds`, `hitTest`, `ports`, `migrate`), tabs and links through the shell.
- Never rename saved-data keys (IndexedDB `teachkit`, settings key, file kind): saved boards must keep loading.
- Books and material the owner adds are private: never commit or upload them.
- Every scene change goes through a serialisable command so undo/redo is exact.
- Saved notes carry `v` (format version). Never break loading of an older version: add a `migrate` step instead.
- Circuit values are SI numbers in `params`; ids are `crypto.randomUUID()`.
- Stylus input policy in ARCHITECTURE.md is mandatory (touch-action none, pointer capture, coalesced events, palm policy, pen eraser `buttons & 32`).

## Workflow
- Run locally: `python3 -m http.server 8000`, open http://localhost:8000 in Chrome.
- Update `CHANGELOG.md` under "Unreleased" with each change.
- Small commits, one build-order step (or part of one) per commit/PR.
- **Shipping (owner's standing instruction):** always go through a pull request, and do it automatically
  without asking: push the branch, open a PR into `main`, merge it once tests pass, and confirm the
  GitHub Actions deploy to Pages (https://kritz1723.github.io/teachkit/) succeeded. Never push straight to `main`.
- Tests live in `tests/` (plain JS, runnable in the browser or with `node --test` for pure logic like netlist and migrate).

## Owner
GitHub: kritz1723 · Repo: https://github.com/kritz1723/teachkit · Licence: MIT
