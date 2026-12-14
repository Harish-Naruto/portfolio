# Deploying the analytics worker (Cloudflare free plan)

The site stays on GitHub Pages (`https://harish-naruto.github.io/portfolio/`).
Only the collector runs on Cloudflare: one Worker plus one D1 database. Both fit
the free plan comfortably (100k requests/day, 5 GB of D1).

Run everything below from the `analytics/` folder.

## 1. Prerequisites

- A free Cloudflare account: https://dash.cloudflare.com/sign-up
- Node 20+ and `npm install` run once in `analytics/`
- Log in: `npx wrangler login`

## 2. Create the database

```bash
npx wrangler d1 create portfolio-analytics
```

Copy the printed `database_id` into `wrangler.toml` (`REPLACE_WITH_YOUR_D1_ID`).

Create the tables (safe to re-run, never drops data):

```bash
npm run db:init
```

## 3. Set the two secrets

```bash
# long random token for the dashboard login
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx wrangler secret put ADMIN_TOKEN     # paste the token

# long random salt for IP hashing
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx wrangler secret put IP_SALT         # paste the salt
```

Keep the admin token in a password manager. Without `IP_SALT` the worker refuses
to record anything.

## 4. Deploy

```bash
npm run deploy
```

Wrangler prints the URL, for example
`https://portfolio-analytics.<your-subdomain>.workers.dev`. Check it:

```bash
curl https://portfolio-analytics.<your-subdomain>.workers.dev/health
```

`ALLOWED_ORIGINS` in `wrangler.toml` is already set to
`https://harish-naruto.github.io` (the origin carries no `/portfolio` path).

## 5. Point the site at it

The GitHub Actions build reads the worker URL from a repository variable.

1. GitHub repo, **Settings, Secrets and variables, Actions, Variables tab**
2. New repository variable: name `ANALYTICS_URL`, value the worker URL from step 4
   (no trailing slash)
3. Re-run the **Build & Deploy** workflow (or push to `main`)

Open the site, browse a couple of pages, then check the data:

```bash
npm run db:query -- "SELECT COUNT(*) FROM events"
```

For local work, copy `.env.example` to `.env.local` at the repo root and set
`VITE_ANALYTICS_URL`. Create `analytics/.dev.vars` containing
`ALLOW_LOCALHOST=1`, `ADMIN_TOKEN=test`, `IP_SALT=test`, and run
`npm run db:init:local` then `npm run dev`.

## 6. Open the dashboard

Go to `https://harish-naruto.github.io/portfolio/admin` and paste the admin token.
The token is kept in `sessionStorage` and gone when the tab closes.

## How the admin side is protected

The `/admin` page is only a front end; it contains no data. Everything private
lives behind `/api/*` on the worker, which enforces:

- **Bearer token.** Every `/api/*` call needs `Authorization: Bearer <ADMIN_TOKEN>`,
  compared in constant time. If `ADMIN_TOKEN` is unset, every call is refused.
- **Origin allowlist.** `/api/*` and `/collect` answer only the allowed origin;
  anything else gets 403. (This stops other websites, not scripts; the token is
  the real lock.)
- **Rate limiting.** 20 `/api` requests per minute per IP (`ADMIN_LIMITER`) and
  60 `/collect` per minute per IP (`COLLECT_LIMITER`), so the token cannot be
  brute forced and the collector cannot be flooded. Adjust in `wrangler.toml`.
- **Not tracked, not linked.** Visits to `/admin` are not counted, and the route
  is `noindex` and linked from nowhere.

Good habits:

- Use the 64 hex character token generated above, never a word.
- Rotate it any time: `npx wrangler secret put ADMIN_TOKEN`, then log in again.
- Never put the token in the repo, in `.env`, or in a GitHub variable.

Optional extra layer: Cloudflare Access (Zero Trust free plan, up to 50 users)
can require your email login in front of the worker's `/api/*`. It needs a
route on a domain you own in Cloudflare, so it does not apply to a bare
`workers.dev` URL, and the dashboard on github.io cannot complete an Access
login, so skip it unless you move the dashboard onto your own domain.

## Privacy upkeep

- **Retention.** A daily cron (03:00 UTC) deletes anything older than
  `RETENTION_DAYS` (180 by default, set in `wrangler.toml`).
- **Delete one visitor** (someone asks you to):

  ```bash
  curl -X DELETE -H "Authorization: Bearer <ADMIN_TOKEN>" \
    "https://<worker-url>/api/visitor?id=<visitor id>"
  ```

  The id is shown in the dashboard's visitor list.
- **Wipe everything:** `npx wrangler d1 execute portfolio-analytics --remote --file=./reset.sql`
  then `npm run db:init`. This is destructive.
- Keep `src/views/LegalView.jsx` (the privacy page) in step with what is collected.

## Troubleshooting

- `npm run tail` streams live worker logs.
- 403 `origin not allowed`: the site origin is not in `ALLOWED_ORIGINS`.
- 500 `server not configured`: `IP_SALT` is not set.
- 429: a rate limit fired; wait a minute.
- Nothing recorded and no errors: `ANALYTICS_URL` was empty at build time, so the
  client sends nothing. Set the variable and rebuild.
- Rate limit bindings error on deploy: update wrangler (`npm i -D wrangler@latest`),
  or delete the two `[[ratelimits]]` blocks (the worker skips limiting without them).
