# Ratings catalogue experiment

The isolated /ratings/ page uses the existing public browser configuration and existing read-only films grants. It lists all active, non-demo films with valid TMDB IDs, ten at a time; each widget is loaded only with an explicit click. Film identity and original title remain visible and the official iframe is not deliberately cropped. No new keys, schema, app changes, or numerical importer activation.

## Optional acquisition experiment — disabled until provider authorization

The app repository's docs/LETTERBOXD_RATINGS.md records a prior HTTP 403 and requires specific written provider permission for numerical acquisition, storage and redisplay. The display-only feature does not grant that permission. Do not run these commands against Letterboxd until the specific screenshot/OCR method and quota have been approved; stop on HTTP or network denial, do not try alternate user agents, proxies or retries.

After the page has deployed and permission is confirmed, install the repository's existing pinned Playwright dependency with npm ci --ignore-scripts and install Chromium via npx playwright install chromium. The optional capture tool requires an explicit environment confirmation and defaults to one film. It captures the normally rendered full film row, preserving visible attribution, and optionally runs locally installed Tesseract for a candidate. It never trusts OCR, edits the database, or treats a failed widget as unrated. A new review directory is required per run. Set FILMSOME_RATINGS_AFTER to the prior resumeAfter UUID to continue, and keep the batch limit within provider-approved quotas (max ten). Never publish screenshots or review files.

```sh
FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED=AUTHORIZED_EMBED_SCREENSHOT node tools/ratings-capture.mjs /tmp/ratings-review-001
```

Manually inspect each screenshot against the film title/year and exact visible weighted average. Set rating to the verified number and reviewed to true only where both identity and score are clear. Missing, blocked, ambiguous and unrated widgets stay unreviewed. Never fabricate additional precision.

```sh
FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED=AUTHORIZED_EMBED_SCREENSHOT node tools/ratings-reviewed-import.mjs /tmp/ratings-review-001/review.json > /tmp/ratings-reviewed.sql
```

Inspect the SQL before running via the existing authorized operator connection. The generated transaction only inserts reviewed missing scores after rechecking current film UUID and TMDB ID; conflicts preserve existing ratings. No service credentials in the website or screenshots. Verify resulting counts and individual score/provenance matches in Supabase. No unattended scheduler enabled. The capture path and OCR have no live acceptance evidence until a specifically authorized test succeeds.

Run focused tests: node --test tests/ratings-lab.test.cjs.
