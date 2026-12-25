# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

The Iran Crisis Report: ten illustrated pages plus a short sources page, published with GitHub Pages from the root of `master`. Pages are static HTML built by a small Node.js script from templates (Nunjucks) and content files (JSON). Browser code is plain ES modules plus three.js for the 3D models, bundled with esbuild.

The site was rebuilt in December 2026. Both earlier designs are frozen in `archive/2026/`.

## Commands

- `npm run build`: builds the 11 pages, `sitemap.xml`, `robots.txt` and `assets/data/search.json`. This is all the daily robot runs.
- `npm run site`: the same, after re-bundling `site/js` into `assets/js` and copying `site/css/site.css` to `assets/css`. Use it after changing any script or style.
- `npm run validate`: checks tags, ids, alt texts, every internal link, anchor and file, the feed, and that July's assessment is word for word unchanged. Run it before every commit.
- `npm test`: tests for the daily updater.
- `npm run site:share`: redraws the pictures shown when a page is shared. Needs Playwright, which is not in `package.json`.
- `python3 site/tools/thinktanks.py`: rebuilds the Think tanks data from `research/2026-12-24/institutions/`.

## Architecture

- `site/build.js`: the page list, the data each page needs, and the render loop. Output goes to the repository root.
- `site/templates/*.njk`: one template per page. `base.njk` is the shell; `parts.njk` holds the source link (`src`) and the scrolling map story (`story`).
- `site/content/*.json`: the words and numbers, one file per page. `events.json` is the dated log used by Now, The war and search. `edition.json` holds the writing date.
- `site/charts.js`: small charts drawn as HTML and SVG at build time.
- `site/js/`, `site/css/site.css`: browser code and styles. Never edit `assets/js` or `assets/css` by hand.
- `assets/`: fonts, pictures, map textures, 3D models and the bundled code.
- `research/2026-12-24/`: the evidence. `domains/` by subject, `institutions/` by think tank, `own-analysis/` for our own satellite and radar counts.
- `sections/`, `css/`, `js/`, `data/`: left from the old site. `sections/last-24h.html` is still live (the daily feed). `sections/analysis.html` is the original of July's assessment. The other files there built the archived edition and are kept for reference.

### Two dates

- `reviewed` in `site/content/edition.json` is the day the written pages are true to. It sets the war-day count and the footer. Change it only when the pages have really been reviewed.
- `date` in `data.json` is moved by the daily robot and dates the headlines only.

### Daily robot (`.github/workflows/daily-build.yml`)

Runs once a day at 11:05 UTC and needs `OPENAI_API_KEY`. It may change only `data.json`, `sections/last-24h.html` and `data/update-manifest.json`, then rebuilds, validates, commits to `master` and deploys. If nothing material changed, it publishes nothing. If pages are added or renamed, update the `git add` list in that file.

## Key constraints

- Never edit the HTML files at the root, in `preview/` or in `atlas/`. The root pages are generated; `preview/`, `atlas/` and the old page names are redirects.
- Never change the July assessment text (`site/content/july-assessment.html`, `sections/analysis.html`). The owner asked for it to be kept, and `npm run validate` compares it with a fingerprint in `edition.json`. New assessments go above it.
- Do not edit `archive/2026/`. It depends on `css/`, `js/`, `data/` and `img/`, so do not delete those.
- Pages in `site/content` are written by people. Automation does not touch them.

## Writing rules

- Open with the answer, then the detail. Plain words, short paragraphs, one voice.
- Put a date and a linked source on every figure that can change.
- Keep facts, claims and predictions apart. What a warring side says is a claim. `struck`, `damaged` and `destroyed` are different things.
- No percentages for scenarios. No counts of sources or notes about the research process on reader pages.
- Do not publish present positions or routes of merchant ships or troops. Use counts, patterns and past dates.
