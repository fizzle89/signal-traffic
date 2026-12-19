# Signal Traffic

Which AI agents are hitting your site, and what are they reading?

Live: https://fizzle89.github.io/signal-traffic/

## What it does

- Reads an access log in the browser and groups requests by agent: AI crawlers, AI search bots, training crawlers, and ordinary visitors.
- Reports which agents hit which paths, how often, and what share of requests came from an agent rather than a person.
- The free report runs from your own log. The paid report and the attribution pipeline below are the commercial side.

## How it works

- `index.html` is the whole report: parsing, matching and rendering happen in the page. The log is never uploaded.
- `signal-att.js` gives each visitor an id, records first touch (referrer, UTM parameters, landing path) and rewrites checkout links so a payment can be traced back to the source that produced it.
- `worker/` is a Cloudflare Worker with D1 that receives those events and Polar `order.paid` webhooks, matches a payment to the visitor's first touch, and keeps revenue by source. It deploys with Wrangler and needs its own database and secrets, configured in `worker/wrangler.toml`.
- `ATTRIBUTION.md` is the owner's manual for that pipeline. `TEST-RECORD.md` records the test runs behind the demo videos, including what is not covered.

## Run

Open `index.html`, or serve the folder with `python3 -m http.server`. No build step and no dependencies for the report itself.

## State

The public report is live. Per `TEST-RECORD.md` (9 November 2026) it was tested end to end against the product's own bundled sample log: 447 requests, 287 agent visits, 13 known agents. That sample is synthetic demo data, not a real server's log, and the record says so. The report has not been run against a real customer's logs in this repo.
