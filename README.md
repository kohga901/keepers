<div align="center">
  <img src="site/public/images/keepers-mark.png" alt="Keepers logo" width="112">
  <h1>Keepers</h1>
  <p>Discover clothing that matches your taste, one swipe at a time.</p>
  <p>
    <a href="https://keepers.fashion/">Web Version</a> ·
    <a href="https://capstone.keepers.fashion/tutorial/">User Tutorial</a> ·
    <a href="#getting-started">Setup</a>
  </p>
</div>

## Table of Contents

- [About the Project](#about-the-project)
  - [Tech Stack](#tech-stack)
  - [Features](#features)
  - [Color Reference](#color-reference)
  - [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Run Locally](#run-locally)
    - [Preview on a Phone with Expo Go](#preview-on-a-phone-with-expo-go)
  - [Build and Deployment](#build-and-deployment)
  - [Running Tests](#running-tests)
  - [Optional Feature Setup](#optional-feature-setup)
- [Usage](#usage)
- [FAQ](#faq)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)

## About the Project

Keepers addresses the difficulty of finding clothing that matches a shopper’s preferences across large online catalogs. The system combines a React Native frontend, a FastAPI backend, and Supabase-hosted database to deliver personalized clothing recommendations. Our image processing pipelines generate visual embeddings of catalog items, which the recommendation engine combines with users’ swipe-based like and dislike feedback to suggest relevant clothing. Users refine recommendations through style, category, color, gender, and price filters. While browsing, users can save items for later, and open original retailer listings for direct purchasing. Keepers also provides price alerts, AI-assisted shopping lookup, and an interactive similarity map that visualizes relationships between clothing items and user preferences. Together, these capabilities support a clothing discovery workflow that connects visual browsing, personalized recommendations, and purchase research within one application.

Keepers was built for the University of Utah Computer Science Capstone.

### Tech Stack

| Part | Technologies |
| --- | --- |
| Frontend | TypeScript, React Native, Expo SDK 58, Expo Router, React Native Web, and the Supabase JavaScript client. Targets iOS, Android, and web. |
| Web styling | React Native `StyleSheet` for the app and plain CSS for the capstone site. The team's technology list also names Tailwind CSS and daisyUI. |
| Web hosting | Cloudflare Pages |
| Backend | FastAPI on Python 3.14 for Windows, macOS, and Linux. Uvicorn, NumPy, the Supabase Python client, and python-dotenv. |
| Backend hosting | Render |
| Database | PostgreSQL through Supabase |
| Authentication and storage | Supabase Auth and Supabase Storage |
| Scheduled jobs | Supabase `pg_cron` invokes an Edge Function for email delivery. A Cloudflare Worker can refresh prices on a schedule. |
| Email | Resend for price-alert emails |
| Machine learning | OpenAI's CLIP for image embeddings, FAISS for similarity search, UMAP for the clothing map, and `rembg` with U²-Net for background removal. The image pipeline also uses PyTorch and Pillow. |
| AI lookup | OpenAI Responses API (`gpt-6.1-terra` by default) with Google Gemini fallback |
| Development tools | Codex, Claude, and GitLab CI |

### Features

#### Base (Rank 1)

- **Swiper (Completed)** — The main screen, where users swipe right to like or
  left to pass on recommended clothing. The server uses those swipes to shape
  the next batch of recommendations.
- **Like and Dislike List (Completed)** — Users can review liked and passed-on
  items in separate tabs, open item details, visit the store page, and recover
  items they disliked by accident.
- **Image Processing Pipeline and Embedding Production (Completed)** — The
  pipeline removes the product photo's background, places the item on white,
  and generates a CLIP embedding that captures its appearance.
- **Web Scraping (Completed)** — Scrapers collect clothing listings from
  online retailers, including the item name, price, photo, gender, and store link.
- **Clothing Database (Completed)** — Cleaned, deduplicated, and tagged listings
  are stored in Supabase with their embeddings for recommendations.
- **User Authentication (Completed)** — Users sign in through Supabase Auth.
  The server verifies sign-in tokens on protected endpoints.
- **Backend FastAPI Framework Setup (Completed)** — FastAPI handles
  recommendation requests and connects the app to the database.
- **Server Hosting (Completed)** — The FastAPI server is deployed on Render.
- **Embedding Graph / Style Map (Completed)** — Users can pan and zoom a UMAP
  map of catalog items, see where their taste sits, and tap nearby items.
- **Live Update of User Coordinates on Graph (Completed)** — The user's
  position on the Style Map updates as they swipe.

#### Planned (Rank 2)

- **Tutorial (Completed)** — New users get a walkthrough when they first
  create an account.
- **Wrapped List / Style Wrap (Completed)** — A recap inspired by Spotify
  Wrapped shows the user's top styles, colors, like rate, and other stats.
  It covers the original Clothes Wrapped feature.
- **Filtering (Completed)** — Users can narrow their feed by price, style,
  color, category, and gender.
- **Deliberate Diversity Injection (Completed)** — The feed mixes in items
  outside the user's usual taste to help them discover new styles.
- **Web Deployment (Completed)** — The web app is deployed to Cloudflare Pages.
- **Reverse Image Lookup / Find it (Completed)** — Users can select **Find it**
  to identify an item with AI, see available purchase listings, and get search
  links to other marketplaces.
- **Switch to FashionCLIP (Dropped)** — The team decided to keep OpenAI's CLIP
  as the embedding model.

#### Advanced (Rank 3)

- **Recommendation Engine and Personalized Algorithm (Completed)** — The
  server builds a preference vector from the user's likes and dislikes,
  gives recent swipes more weight, and uses it to rank the catalog.
- **Why Am I Seeing This? (Completed)** — The **Why this?** tag on feed cards
  explains which past likes helped lead to a recommendation.
- **Trending Items Recommendation (Completed)** — The feed includes trending
  items based on what other users have been liking.
- **Price Alerts (Completed)** — Users can set a target above or below the
  current price on a liked item. When the catalog price reaches the target,
  Keepers sends an in-app notification and an email when email delivery is enabled.
- **Settings with Account Setup (Completed)** — Users can set up and manage
  their account in Settings.
- **CI/CD (Completed)** — GitLab CI runs automated checks for qualifying
  updates to `main` on the GitLab.com mirror and deploys the web app.
- **Community Upload Feature (Added)** — Signed-in users can submit clothing
  listings for review. An admin approves submissions before they enter the catalog.

### Color Reference

| Light theme | Hex |
| --- | --- |
| Background | `#F2EBDD` |
| Primary sage | `#6D9773` |
| Text green | `#1E6B4C` |
| Accent gold | `#FFBA00` |

The complete light and dark palettes are defined in the [app theme](Keepers/constants/theme.ts).

### Environment Variables

Use the same Supabase project for the app and the API. Copy the backend example
to `server/.env` and the app example to `Keepers/.env.local` before filling in the
values. [Backend example](server/.env.example) · [App example](Keepers/.env.example)

| File | Variable | Value |
| --- | --- | --- |
| `server/.env` | `SUPABASE_URL` | Supabase project URL |
| `server/.env` | `SUPABASE_KEY` | Server-side secret or legacy `service_role` key |
| `Keepers/.env.local` | `EXPO_PUBLIC_SUPABASE_URL` | Same Supabase project URL |
| `Keepers/.env.local` | `EXPO_PUBLIC_SUPABASE_KEY` | Publishable or legacy `anon` key |
| `Keepers/.env.local` | `EXPO_PUBLIC_SERVER_URL` | FastAPI URL reachable from the app |

Keep server and AI provider secrets in `server/.env` or the backend host's
environment. Expo embeds `EXPO_PUBLIC_*` values in the client bundle.
[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)

Set the FastAPI URL for the device running the app.

| Device | Local FastAPI URL |
| --- | --- |
| Browser on the development computer or iOS Simulator | `http://localhost:8000` |
| Android Studio emulator | `http://10.0.2.2:8000` |
| Phone on the same Wi-Fi | `http://<development-computer-LAN-IP>:8000` |

## Getting Started

### Prerequisites

- **Node.js 22.x (22.13 or later)** and npm to match CI. [Expo SDK requirements](https://docs.expo.dev/versions/v58.0.0/)
- **Python 3.14** with pip. Render pins Python 3.14.3. [Version file](server/.python-version)
- **Git** and access to the capstone GitLab repository.
- Access to a configured Supabase project and a test account. The database needs
  the Keepers schema, policies, and populated catalog and embeddings. Ask the
  team for the base schema and catalog export when provisioning a separate
  project. The repository's SQL files cover individual features.
- A web browser or **Expo Go** compatible with SDK 58 for a mobile preview.
  [Expo Go](https://expo.dev/go)

### Installation

Clone the capstone repository and enter it.

```bash
git clone https://capstone.cs.utah.edu/keepers/keepers.git
cd keepers
```

From the repository root, set up the API in a virtual environment. The pinned
dependencies in `requirements-test.txt` also cover the core API when installed
with Uvicorn. The API loads existing catalog embeddings at startup.

**Windows (PowerShell)**

```powershell
cd server
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-test.txt uvicorn==0.44.0
```

**macOS or Linux**

```bash
cd server
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements-test.txt uvicorn==0.44.0
```

From the repository root in a second terminal, install the app dependencies.
`npm ci` reads the lockfile and runs the swiper compatibility patch.

```bash
cd Keepers
npm ci
```

### Run Locally

Fill in the [environment variables](#environment-variables) before starting both
processes. From `server/`, run the command for your platform.

**Windows (PowerShell)**

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**macOS or Linux**

```bash
.venv/bin/python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Wait for `SERVER READY`. The API reference is available at <http://localhost:8000/docs>.

From `Keepers/` in the second terminal, start Expo.

```bash
npm start
```

Press `w` for the browser, `a` for a configured Android emulator, or `i` for
the iOS Simulator on macOS.

#### Preview on a Phone with Expo Go

1. Install **Expo Go** for SDK 58 and connect your phone and computer to the same
   Wi-Fi network. Keep FastAPI running and set `EXPO_PUBLIC_SERVER_URL` in
   `Keepers/.env.local` to `http://<development-computer-LAN-IP>:8000` if the API
   is running on your computer. Restart Expo after changing this value.
2. Scan the QR code printed by `npm start` in the terminal.
   - **Android** — Open Expo Go, tap **Scan QR Code**, and point it at the terminal.
   - **iPhone** — Run `npx expo login` on your computer and sign in to Expo Go
     with the same Expo account. Scan the code with the iPhone Camera and tap
     the banner to open it in Expo Go.
3. Once Keepers opens, sign in with your Keepers account.

If the phone can't load the Expo bundle over Wi-Fi, restart Expo from `Keepers/`
with `npm start -- --go --tunnel` and scan the new code. The phone still needs a
reachable FastAPI URL for recommendations. [Expo's device setup guide](https://docs.expo.dev/get-started/start-developing/)

### Build and Deployment

From `Keepers/`, set `EXPO_PUBLIC_SERVER_URL` to the API address your users can
reach, export the web app, and preview it locally.

```bash
npm run build:web
npx expo serve --port 8080
```

Open <http://localhost:8080>. The production bundle is in `Keepers/dist/`.
GitLab CI builds and uploads that directory to Cloudflare Pages.
[Deployment pipeline](.gitlab-ci.yml)

### Running Tests

Run `npm test` from `Keepers/`. From `server/`, run
`python -m unittest discover -s tests -v` with the Python interpreter from the
virtual environment. Both suites run without external services or credentials.

### Optional Feature Setup

- **AI shopping.** Configure `OPENAI_API_KEY` and optionally `GOOGLE_AI_API_KEY`
  in the backend environment. The app can offer name-based marketplace links
  when AI lookup is unavailable. [Provider settings](server/.env.example)
- **Price alerts.** For a fresh database, apply [base alerts](supabase/price_alerts.sql),
  [increase alerts](supabase/price_alert_increases.sql),
  [read permissions](supabase/price_notification_read_permission.sql), and
  [notification dismissal](supabase/price_notification_dismissal.sql) in order.
  For notification details and email preferences, then apply the
  [email queue](supabase/price_alert_emails.sql),
  [email preferences](supabase/price_alert_email_preferences.sql), and
  [notification details](supabase/price_notification_details.sql).
  For email delivery, configure `RESEND_API_KEY` and `PRICE_ALERT_EMAIL_FROM`,
  deploy the [Supabase Edge Function](supabase/functions/price-alert-emails/),
  and follow the [scheduler setup](supabase/price_alert_email_schedule.sql).
  [Automatic price refresh setup](workers/price-refresh/README.md)
- **Easy Upload.** Use the virtual environment's Python to run
  `python -m pip install -r requirements.txt` from `server/`, set
  `ENABLE_ADMIN_UPLOAD=1` in `server/.env`, and start the API with
  `--host 127.0.0.1`. Open <http://localhost:8000/static/upload.html>.
  Git is required for the CLIP dependency. Building `psycopg2`
  from source may require a C compiler, Python and PostgreSQL client headers,
  and `pg_config`. [Full dependencies](server/requirements.txt) ·
  [Psycopg build prerequisites](https://www.psycopg.org/docs/install/#build-prerequisites)
