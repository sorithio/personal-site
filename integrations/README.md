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

The `intervals-stats` Worker already has the working Intervals.icu credentials.
Deploy `workers/intervals.js` on that existing Worker with both of its bindings
preserved. The root route continues to serve the current homepage. The new
`/reconciled` route uses the verified 2026 history through the configured cutoff
and adds later Intervals.icu runs. The baseline expires at the calendar-year
boundary. Updates to the historical checkpoint require an updated activity
export and a Worker deployment.

The Pages Function tries the corrected route, then falls back to the root when
the corrected route is unavailable. It needs no Intervals.icu key of its own.
Compare the corrected YTD figure with the activity log before merging the site PR.
