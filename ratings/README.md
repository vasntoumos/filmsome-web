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


## Missing-ratings review mode (January 2027)

The 30 and 31 December 2026 automated runs failed on the actual official embed document with HTTP 403, not on the website catalogue. The catalogue files had not changed since 23 December. No change to iframe origin, URL or referrer policy is made to try to bypass a denial.

The separate `/ratings/review/` page accepts a local JSON manifest, displays exactly one film at a time, and loads the original official widget only after a deliberate click. There is no automation, proxy, cross-origin frame reading, or database access on this page. Confirm the visible title/year and exact displayed score; mark unavailable if a score cannot be established. If the provider denies access, stop immediately and export partial progress. The browser cannot infer HTTP status from the cross-origin frame load event.

Manifest format: `{"version":1,"method":"manual_widget","records":[{"filmId":"<film UUID>","tmdbId":123,"title":"Film title","titleEn":null,"year":2000,"firstScreening":null}]}`. Maximum 200 records, ordered by the operator's priority. Exported JSON can be reopened later to continue only pending rows after access has been resolved. It contains no credentials. Keep review files private.

Only use the review process for authorized manual acquisition, storage and public redisplay. The existing offline SQL generator accepts this manifest format using a distinct explicit confirmation:

```sh
FILMSOME_LETTERBOXD_EMBED_ACQUISITION_APPROVED=AUTHORIZED_MANUAL_WIDGET_REVIEW node tools/ratings-reviewed-import.mjs filmsome-ratings-review.json > /tmp/ratings-reviewed.sql
```

Review the output before applying with the approved operator connection. Only verified scores are inserted, current film UUID and TMDB ID are checked again, and existing scores are never overwritten. Nothing is written automatically. This is a temporary operator workflow; it does not restore access for the blocked automated importer. No live provider calls are made by tests.

Generate the current prioritized Paris manifest with the read-only `tools/ratings-review-queue.sql` using the existing authorized operator connection. It takes the first 200 missing ratings by next screening (21 days), excludes demo/archived/unapproved sources, and does not change the database. If no candidates are returned, there is nothing to review.


## One-page programme display

`/ratings/programme/` uses the existing public, read-only programme discovery RPC, with the same 21 Paris calendar dates, a fixed per-load clock, and bounded keyset pagination (500 films per database call, up to 2,000). It displays the full selected catalogue on a single page, missing-score films by default or all upcoming films via the selector. No GitHub refresh job is necessary: Refresh programme loads the current own-database catalogue without reloading existing visible widget elements. No source credentials or new Supabase grants are added.

Each full official widget uses the unchanged provider URL and native browser lazy-loading for ordinary visible scrolling. Never crop attribution or load all hundreds of third-party frames concurrently. Stop widgets if access is denied. No script reads cross-origin frames, captures screenshots, changes request identity, retries denied requests, extracts numbers, or writes scores. This is a display page only. Numerical acquisition/storage and automated capture still require the appropriate provider authorization; the blocked GitHub acquisition job is independent.


### Compact PDF capture

Compact layout is on by default and displays two columns on a phone, scaling each complete widget (including its native attribution) rather than cropping or extracting its contents. Use the Compact layout toggle to return to the larger widgets. The missing-score list remains the default; refresh reads the current programme only. Scroll manually to the end of the selected list before saving so native lazy loading has a chance to display each widget. Use Safari's Full Page capture for the compact missing list, or Print / Save PDF for a paginated A4 document if the selection is unusually long (including the full programme). The print layout preserves all cards and does not add provider calls or automation. A blank/unrated/unavailable frame is not a verified score; stop on access denial. Exports remain operator-provided evidence, not an unattended importer.
