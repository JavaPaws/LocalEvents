# Every-other-week event sweep

This folder is a placeholder for the automated sweep described in the Local Events Calendar spec (v1.0).

## How it works (once the site is live)

- **Cadence:** Muse checks the agreed sources every other week. The cadence can be adjusted later.
- **Publishing:** New or changed events go live automatically. There is no approval step.
- **What the sweep looks for:** Sources that automate cleanly — chamber calendars, city and parks pages, local news event listings, Eventbrite, and venue sites such as Renninger's and High Point Climbing in Orlando.
- **Facebook:** Event pages stay manual for now.
- **Noreen:** Downtown Mount Dora coverage may also come from Noreen's regular visits.

There is no scraping code in this repository yet. The GitHub Actions workflow at `.github/workflows/sweep.yml` is disabled: it only runs if someone starts it by hand, and the biweekly schedule is commented out.

## Manual additions

Brian or Noreen can send an event to Muse by chat or email. Muse adds it to `data/events.json` and it publishes with the rest of the site. There is no web form, GitHub issue form, or need to edit the repo by hand.

Each occurrence of a repeating event is listed on its own, with a short `recurrence_note` such as "every first Saturday."
