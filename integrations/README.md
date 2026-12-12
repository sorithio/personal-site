# Reading and running feeds

Cloudflare Pages serves these routes with the Hugo site. Configure variables for the
`personal-site` Pages project before deploying the commit that adds the functions.

## Reading Log

1. Create a standalone Google Apps Script project and paste in `books-feed.gs`.
2. Under Project Settings → Script properties, set `BOOKS_SHEET_ID` to the ID from your
   Books 2026 spreadsheet URL and `BOOKS_TAB` to `books_2026`.
3. Deploy it as a Web app with “Execute as me” and access set to “Anyone.” Authorize access
   as the spreadsheet owner. The response publishes titles, authors, dates, ratings, and
   reviews. Keep the original spreadsheet’s sharing settings private.
4. Set `BOOKS_FEED_URL` in Cloudflare Pages to the deployed `/exec` URL and check that
   `/api/books` returns the public fields. Updates appear within five minutes of an
   earlier successful request.

Use the existing header order for a new annual spreadsheet and update the script properties
to switch the log’s source.

## Running

Set the Intervals.icu API key as an encrypted `INTERVALS_API_KEY` secret in the Pages
project. The route requests activities from the start of the year, including the prior
December when the current week straddles New Year's Day. Run, TrailRun, and VirtualRun
records count when they include a recorded distance. Without the key, the route keeps
using the existing Worker and labels its total as coming from the existing feed.

To use a verified activity export as a starting point, set the optional
`RUNNING_BASELINE` Pages variable to a JSON object with `through` (the last
complete local date as YYYY-MM-DD) and `meters` (the total for that year through
that date, inclusive). Use the America/Chicago calendar for the cutoff.

The site adds only runs after that date to the verified YTD total. The baseline
expires at the calendar-year boundary. Weekly mileage and the latest run still
come from the live activity feed. If you have a newer complete export, advance
the baseline through its last complete day, using the same local timezone.

From the cutoff onward, sync Garmin or another device directly to Intervals.icu and
enter manual runs there, or import their original activity files. Its API returns
empty records for Strava-sourced activities, including entries recorded only in
Strava. Keep the duplicate-detection check in Intervals.icu when switching sources.
Compare the new YTD total with your activity log before rolling the site update out.
