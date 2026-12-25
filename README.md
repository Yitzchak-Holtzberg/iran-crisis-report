# Iran Crisis Report

A plain-language report on the 2026 Iran war: ten illustrated pages and a short
sources page, built as static HTML and published with GitHub Pages.

Live: https://yitzchak-holtzberg.github.io/iran-crisis-report/

| Page | File | What it answers |
|---|---|---|
| Now | `index.html` | What is happening, with the war replayed day by day |
| The war | `war.html` | How it got here |
| The strait | `strait.html` | How the oil gets out, and what it costs |
| Forces | `forces.html` | The weapons, in 3D |
| Inside Iran | `inside-iran.html` | What this winter is like, and who holds power |
| The region | `region.html` | Yemen first, then every neighbor |
| Diplomacy | `diplomacy.html` | Why there is no deal |
| Assessment | `assessment.html` | Our judgments, with July's kept in full |
| Think tanks | `think-tanks.html` | Who said what, and who was right |
| What's next | `next.html` | Four ways this could go |
| How we know | `sources.html` | Sources, methods and credits |

## Build and check

```bash
npm install
npm run build      # pages only
npm run site       # after changing site/js or site/css
npm run validate
npm test
```

Pushing to `master` publishes the site.

## Where things are

```text
site/content/       the words and numbers, one file per page
site/templates/     page layouts
site/build.js       puts the two together
site/js, site/css   browser code and styles (bundled into assets/)
site/validate.js    checks links, anchors, files, tags and the July text
assets/             fonts, pictures, map textures, 3D models
research/           the evidence behind the pages
sections/last-24h.html, data.json   the daily headlines
archive/2026/       both earlier designs, as they stood on December 24, 2026
atlas/, preview/ and old page names   redirects to the new pages
```

`css/`, `js/`, `data/` and `img/` now serve the archive. Do not delete them.

## Changing a page

1. Edit its file in `site/content/`. Change the layout only in `site/templates/`.
2. Give every new figure a date and a linked source.
3. Run `npm run build` and `npm run validate`, and look at the page.
4. When the pages have been reviewed against current reporting, move `reviewed`
   in `site/content/edition.json` to that day.

Never edit the HTML at the root. Never change the July assessment text.

See `STRUCTURAL_GUIDELINES.md` for the editorial rules and `AI-ZONES.md` for the
limits on automation.

## Automated update

`.github/workflows/daily-build.yml` runs once daily at 11:05 UTC and can also be
triggered manually.

The routine pipeline uses `gpt-5.6-luna` through the OpenAI Responses API:

1. searches the last seven days, prioritizing the last 72 hours;
2. follows relevant leads with built-in `web_search` (at most ten tool calls);
3. drafts zero to five new developments in a separate JSON response;
4. validates dates, lengths, source tiers, confidence, and URLs against search provenance;
5. merges even one accepted item into the existing feed, keeping at most five rows;
6. refreshes the headline date, rebuilds the pages, validates and deploys only when public content changes.

Empty or duplicate results preserve the feed and its timestamps. Failed searches,
incomplete responses, and wholly rejected candidate sets fail the run without
publishing. Research responses, source metadata, candidates, rejection reasons,
and no-change manifests are saved in the run's diagnostics artifact (14 days),
not in the public Pages payload. The API exposes consulted sources and tool
output, not every internal search-engine result.

The model is configurable through `OPENAI_ROUTINE_MODEL`. Routine mode needs only
`OPENAI_API_KEY`; the optional structural research path still uses Brave.

### Protected from routine automation

The daily run changes only the headlines and their date. Everything in
`site/content`, `site/templates`, the styles, the scripts, the maps and the
archive is edited by people. The older zone updater has an empty allowlist, and
the older direct page writer throws an error if called.

### Update modes

| Mode | Behavior |
|---|---|
| `auto` | Alias for the safe routine latest-feed refresh |
| `routine` | Safe routine latest-feed refresh |
| `structural` | Routine refresh plus a review-only research proposal |

`structural` mode never rewrites a page. It first performs a wider institutional
harvest—prioritizing CSIS, RAND, IISS, RUSI, Carnegie, Chatham House,
Brookings, CFR, Atlantic Council, and CTP–ISW—and writes a proposal under
`research/proposals/`.

Run locally:

```bash
set OPENAI_API_KEY=...
node scripts/ai-update.js
```

PowerShell:

```powershell
$env:BRAVE_API_KEY = '...'
$env:OPENAI_API_KEY = '...'
$env:UPDATE_TYPE = 'structural'
node scripts/ai-update.js
```

Validate updater configuration without API keys:

```bash
npm run validate:update
```

### Required GitHub secrets

- `OPENAI_API_KEY`
- `BRAVE_API_KEY` (only for structural review proposals)

The updater verification workflow runs regression tests and build validation on
PRs. After merge, manually run **Updater verification** on an approved branch
for a real routine API pass. The live job uses the existing `github-pages`
environment and respects its branch protections; PR branches cannot access it.
The live check uploads diagnostics and proposed content, never commits or
deploys the test output. Use `npm test` for local regression tests.

## Evidence language

- `struck`, `damaged`, and `destroyed` are not interchangeable.
- A belligerent release establishes that party's claim, not independent effect.
- Inventory, availability, readiness, and operational effect are separate.
- Hormuz status requires date, measure, vessel scope, and treatment of hidden
  traffic.
- The last-known enriched-uranium inventory is not a current accounting.
- Opposition visibility is not representative public opinion.
- Scenarios use mechanisms and indicators, not unsupported percentages.
