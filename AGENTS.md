# AGENTS.md

Instructions for AI agents working on this repository. User-facing text and docs are Korean; code, identifiers, and comments are English.

## What this is

A static, beginner-oriented AI training site (Korean). The site does not call any AI; learners copy prompts into their own AI service. Read `docs/progress.md` first for current status and open items, then `docs/decisions.md`.

## Constraints

- Plain HTML/CSS/JS only. No frameworks, build steps, CDNs, web fonts, analytics, or external requests. Must run on GitHub Pages and from a local static server.
- Scripts are classic `<script>` tags (no ES modules, no `fetch` of local JSON) so `file://` keeps working.
- Out of scope: login, database, admin, server-side progress, AI API, chatbot, analytics, scoring.
- Keep the 20% theory / 80% practice balance and the fixed task-card structure (goal → steps → prompt → expected → example → checks → complete).

## Files

- `assets/js/content.js` — all curriculum content (`window.AWG_CONTENT`). Most edits happen here.
- `assets/js/app.js` — hash router (`#/`, `#/step/NN`, `#/step/NN/<taskId>`), rendering, copy, progress (`localStorage` key `awg-progress-v1`), STEP 06 worksheet.
- `assets/css/style.css` — styles; mobile breakpoints at 899px and 640px. Dark palette in `:root` (default), light palette in `:root[data-theme="light"]`. Use color variables only, never hard-coded colors, so both themes work. Theme choice is stored in `localStorage` key `awg-theme`.
- `practice-files/*.txt` — fictional practice documents. Their deliberate ambiguities are listed in `docs/requirements.md`; keep examples/checks in `content.js` consistent with them.

## Images

- Render images from HTML with headless Edge (no Pillow or other deps):
  `msedge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --user-data-dir=<temp dir> --window-size=W,H --screenshot=<out.png> file:///<abs path>.html`
- `tools/` holds HTML sources for generated images. Raw user captures stay in `captures-raw/` (gitignored); publish only masked/annotated copies under `assets/img/`. Masks must be baked into the PNG, never CSS overlays.

## Content rules

- Fields `html`, `desc`, `goal`, `expected`, `steps[]`, `checks[]`, `alert.title`, `alert.html`, `tip`, `locked`, `confirm` are trusted author HTML. `alert` renders a highlighted warning box after the checks; use it for one must-see action. Never route user input into them.
- `prompts[].text` and `example` are plain text and are escaped. `[brackets]` in prompts render as "replace this" highlights; do not use brackets for literal text in prompts.
- Never rename an existing task `id` (it is the progress key). New tasks need unique ids.
- `draft` on a step: banner, disabled checkboxes, excluded from progress. `locked` on a task: lock note, excluded from progress.
- `tabs` blocks (e.g. ChatGPT / Claude in STEP 04) hold explanation blocks only. Never put tasks inside tabs: progress counts top-level tasks only. The selected tab is saved in `state.tabs`.
- `procedure` items may carry `prompts` (copy buttons) and `screenshot`.
- All user input (worksheet) must go through `esc()` or `textContent`.

## Security and disclosure (critical)

- The site may be publicly reachable. Do not add real company, customer, project, or account data, internal URLs, credentials, or unredacted screenshots.
- Sidekick (STEP 04/05): do not invent menu names, URLs, or auth flows. Keep unconfirmed items as `confirm` placeholders until the user supplies verified information and approves disclosure.
- Do not create Sidekick tickets or other real data while developing content. The ticket-registration task stays `locked` until a test environment is confirmed.
- Repository creation, visibility changes, and deployment require explicit user confirmation (account and disclosure scope).

- `index.html` loads CSS/JS with a `?v=` version query. Bump it whenever CSS or JS changes, so GitHub Pages caching (10 min) never mixes new HTML with old scripts.

## Verification checklist

1. `node --check assets/js/app.js` and load `content.js` in Node to check unique task ids and that `files[*].href` exist.
2. Serve with `python -m http.server 8000 --bind 127.0.0.1` and check: home, each step, copy buttons, checkbox → progress + persistence after reload, worksheet, reset, no console errors.
3. Check 375px (mobile), 768px (tablet), and desktop widths for horizontal overflow.
4. Grep for URLs, emails, and secret patterns before committing.

## Handoff

Update `docs/progress.md` (status, test results, next steps) and `docs/decisions.md` (new decisions) at the end of substantive work. Keep docs short and practical.
