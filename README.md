# Casa Kruse Local Events

A free, public calendar of craft fairs, antiques markets, festivals, climbing competitions, and similar happenings around Apopka and nearby towns. It is meant for family and friends planning a visit — for example, knowing when to book at Casa Kruse because a busy weekend is coming.

The house brand is **Casa Kruse**. The header uses a placeholder logo of an orange cat; please send the real Casa Kruse logo (the humorous orange-cat mark) so it can replace `assets/logo.png`.

Tagline: *Curated by the house cat.*

This is a plain static site for GitHub Pages. There is no build step. The page is HTML, CSS, and JavaScript that reads `data/events.json`, so it works as soon as Pages is turned on.

## What the page shows

- A rolling **next three months** of events, grouped by month, as the main view.
- **Town filters** for Apopka, Mount Dora, Altamonte Springs, Sanford, and Orlando.
- A lighter **year-ahead highlights** list of events marked `major` for the next 12 months.
- Optional **planning tips** on each event (`notes`).
- A required **source link** on every listing.

A map view and a subscribable calendar feed (`.ics`) are deferred to a later version.

Towns and venues in scope for v1: **Apopka** (primary), **Mount Dora** (including downtown), **Altamonte Springs**, **Sanford**, **Renninger's** in Mount Dora, and **High Point Climbing** in Orlando.

## Repository layout

```
index.html                 # GitHub Pages site (repo root)
css/styles.css
js/calendar.js             # shared date/filter helpers (browser + Node)
js/app.js                  # page behavior
data/events.json           # the events list (source of truth)
data/events.schema.json    # JSON Schema for that file
assets/logo.png            # header logo (replace with the real Casa Kruse mark)
assets/logo-placeholder.svg
SOURCES.md                 # living list of sources to watch
scripts/validate.js        # checks events.json against the schema
scripts/preview-check.js   # checks filters and date windows
scripts/sweep/README.md    # how the every-other-week sweep will work
.github/workflows/validate.yml
.github/workflows/sweep.yml  # disabled placeholder, workflow_dispatch only
NEXT-STEPS-FOR-BRIAN.md    # short checklist for publishing this repo
```

The site is served from the **repository root**, not `/docs`.

## Event data

Each object in `data/events.json` has:

| Field | Notes |
| --- | --- |
| `title` | Event name |
| `start` / `end` | Dates, plus times when known. Use `YYYY-MM-DD` or an ISO date-time with offset (Eastern Time). |
| `town` | `Apopka`, `Mount Dora`, `Altamonte Springs`, `Sanford`, or `Orlando` |
| `venue` | `name` and `address` |
| `category` | `craft fair`, `antiques`, `festival`, `market`, `climbing`, or `other` |
| `major` | `true` puts the event in the year-ahead highlights |
| `source_url` | Link to the original listing (required) |
| `recurrence` | `one-time`, `weekly`, `monthly`, or `annual` |
| `recurrence_note` | For example, "every first Saturday". Each occurrence is still its own entry. |
| `notes` | Optional planning tip |
| `origin` | `sweep` or `manual` |
| `date_added` | Date the entry was added, `YYYY-MM-DD` |
| `id` | Stable unique id for this occurrence |

As of December 19, 2026, the placeholder sample events have been removed and the file holds real upcoming events gathered in a one-time sweep. Each repeating event (for example a weekly market) is listed once per occurrence, with a `recurrence_note` such as "every Saturday".

Validate the data file:

```bash
node scripts/validate.js
node scripts/preview-check.js
```

The validate workflow runs those same checks on every push.

## Preview locally

Do not open `index.html` as a file. The page loads `data/events.json` with `fetch`, which browsers block on the `file://` protocol.

From this directory:

```bash
python3 -m http.server 8080
```

Then open http://127.0.0.1:8080/

## Updates

- **Automated sweep:** once the site is live, Muse checks agreed sources every other week and publishes new or changed events directly, with no approval step. See `scripts/sweep/README.md`. The workflow in `.github/workflows/sweep.yml` is only a disabled placeholder for now.
- **Manual additions:** Brian or Noreen send the event to Muse by chat or email. Muse adds it to `data/events.json`. There is no form and no need to edit the repo by hand.

## Publish to GitHub Pages (when you are ready)

These steps are also listed in `NEXT-STEPS-FOR-BRIAN.md`.

1. On GitHub, under the **JavaPaws** account, create a new **public** repository named `local-events-calendar`. Do not add a README, license, or `.gitignore` (this project already has them, and a clean empty repo makes the first push straightforward).
2. Tell Muse the repo name. Either connect GitHub to Grok Bot / Cursor, or provide a fine-grained token scoped to just that repo (Contents read/write, plus Pages and Actions if those scopes are offered). Do not paste a token into chat; use the secure form Muse sends.
3. Muse will push this prepared project, remove the sample events, seed real events, turn on Pages, and start the every-other-week sweep.

To turn on Pages yourself later: in the repo, go to **Settings → Pages**, set Source to **Deploy from a branch**, branch **main**, folder **/ (root)**, and save. The site will be at:

https://javapaws.github.io/local-events-calendar/

## Logo

`assets/logo.png` is a placeholder (an orange cat on a cream badge, sourced from `assets/logo-placeholder.svg`). Send the real Casa Kruse logo image and it can be dropped in as `assets/logo.png` without changing the HTML, as long as the file is roughly square.
