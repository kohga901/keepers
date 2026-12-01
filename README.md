# Keepers

Keepers is a clothing recommendation app. A React Native (Expo) frontend lets a
user swipe through clothing items; a FastAPI backend serves recommendations
from a Supabase-hosted database using image embeddings built by the
processing/ML pipelines in this repo.

## Repo layout

| Folder | What it is |
| --- | --- |
| `Keepers/` | Expo / React Native app (the mobile frontend) |
| `server/` | FastAPI backend (recommendation API, talks to Supabase) |
| `Image_Process_PL/` | Image processing pipeline (background removal, embeddings) |
| `ML_Pipeline/` | ML scripts used to build/update the recommendation model |
| `Scrapers/` | Scrapers used to collect clothing item data/images |
| `site/` | Public capstone About, Team, and Tutorial pages; see [site setup](site/README.md) |

## AI shopping lookup

Find it works on mobile and web through the FastAPI server. Users sign in to
Keepers and do not supply AI keys or choose a provider. The server first uses
OpenAI's `gpt-6.1-terra` to identify the item and find purchase listings. The server
uses that identification to build the static marketplace URLs shown under
"Search other markets", without another AI call. Gemini is tried once only if
the OpenAI lookup fails.
Configure `OPENAI_API_KEY` and `GOOGLE_AI_API_KEY` only on the backend (in
Render's environment settings for production). `AI_LOOKUP_MODEL` optionally
overrides the OpenAI model; Gemini uses `gemini-3.5-flash-lite`.
`AI_LOOKUP_PROVIDER` is no longer used. Missing OpenAI credentials also allow
Gemini fallback. If the AI lookup fails or the server cannot be reached, the
frontend builds marketplace search links using only the item's name already
loaded in the app. These links are labeled as name-based searches and include no
verified purchase listings. This final fallback needs only the updated frontend;
it does not require a Render deployment. Sign-in errors and cancelled requests
still stop the lookup.
See [server/.env.example](server/.env.example) for provider and usage-limit
configuration. Keepers authentication, request validation and usage limits run
before any provider work and do not trigger Gemini. One lookup allowance can
include both provider calls. Successful empty results do not trigger fallback.
OpenAI results are cached for an hour; Gemini fallback results for one minute,
after which a new search retries OpenAI. Name-based links are created locally
without another network request or a cache. On fallback, Gemini identifies the item
and the server builds the same marketplace search links, without verified product
listings. Authentication, request validation and lookup limits still protect AI
provider calls. Server limits and caches remain per process and reset on restart.
The recommendation pipeline is unchanged.

## Price alerts

Price alerts work inside Expo Go: set a target on a liked item in History, then
use the bell to view notifications and manage targets. A target above the current
catalog price watches for that price or more; a lower target watches for that
price or less. Each saved alert fires once and can be set again.
Apply `supabase/price_alerts.sql`, then `supabase/price_alert_increases.sql` in the
Supabase SQL editor before running the updated app. For an existing installation,
apply only `supabase/price_alert_increases.sql`; existing alerts keep watching for
decreases. Alerts depend on updates to existing catalog prices. Automatic
merchant-price refresh is provided by the optional Worker below; remote push
is outside the price-alert implementation.
See [PRICE_ALERTS.md](PRICE_ALERTS.md) for the implementation choices and setup.

An optional [Cloudflare price-refresh Worker](workers/price-refresh/README.md)
reads the catalog's existing retailer URLs and extracts current offer prices.
It ships in dry-run mode with reviewable reports and makes no Supabase changes
until writes are explicitly enabled. See its README for local preview,
deployment, supported sources and limitations.

For increase/decrease labels in notifications and emails with item images, apply
`supabase/price_notification_details.sql` after the increases and email-queue SQL,
then deploy `supabase/functions/price-alert-emails` and update the app. New
notifications retain the direction and image URL from when the alert fired.
Older notifications show a generic label if their direction cannot be recovered.

Apply `supabase/price_notification_dismissal.sql` before using the app's Clear and
Clear all notification actions. Clearing hides notifications and removes them from
the unread count while retaining queued emails and active alerts. Tap a notification
to open its item details in Like List.

## Testing

Run `npm test` from `Keepers/`. For backend and ingestion tests, install
`server/requirements-test.txt` and run
`python -m unittest discover -s server/tests -t server -v` from the repo root.
Tests run without external services or credentials. See [TESTING.md](TESTING.md)
for setup, functional coverage, validation results and the four known production
bugs reproduced by the suite.

## Running the app

For automatic frontend releases from `main` to Cloudflare Pages, see
[WEB_DEPLOYMENT.md](WEB_DEPLOYMENT.md).

You need two things running at once: the **backend server** and the **Expo
frontend**.

> **Note:** Both the frontend and backend need real Supabase credentials to
> actually load data (login, the clothing catalog, recommendations, etc. all
> come from Supabase). If you don't have keys for this project, the steps
> below will still get the app installed and running, but screens that fetch
> data will error out or show nothing. Reach out to the team if you need
> working credentials for a demo.

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS) and npm
- [Python 3.14](https://www.python.org/downloads/)
- The [Expo Go](https://expo.dev/go) app on your phone, or an Android/iOS
  simulator, to view the frontend

### 1. Frontend (`Keepers/`)

```bash
cd Keepers
npm install
```

Copy `.env.example` to `.env.local` and fill in the values (ask the team for
Supabase/server keys):

```bash
cp .env.example .env.local
```

Start the app:

```bash
npx expo start
```

This prints a QR code — scan it with Expo Go (Android) or the Camera app
(iOS) to open the app on your phone, or press `a`/`i`/`w` in the terminal to
open an Android emulator, iOS simulator, or web browser.

### 2. Backend (`server/`)

```bash
cd server
py -3.14 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `server/` with your Supabase credentials:

```
SUPABASE_URL=
SUPABASE_KEY=
```

To use the Easy Upload page (`/static/upload.html`), also add
`ENABLE_ADMIN_UPLOAD=1`. Uploading loads PyTorch and CLIP, which does not fit
in the hosted server's memory, so it is switched off unless this is set. Leave
it unset on Render; items uploaded locally show up there after a restart.

Start the API:

```bash
uvicorn main:app --reload --host 0.0.0.0
```

By default the frontend expects the server URL in `Keepers/.env.local`
(`EXPO_PUBLIC_SERVER_URL`) — point it at wherever `server/` is running
(e.g. `http://localhost:8000`, or an ngrok tunnel if testing on a physical
device that can't reach `localhost`).

### Shortcut (Windows)

[`dev.bat`](dev.bat) launches both the server and the Expo frontend in
separate terminal windows in one step, once both `Keepers/` and `server/`
are set up as above:

```bash
dev.bat
```
