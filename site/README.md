# Keepers capstone website

Public About, Team, and Tutorial pages for reviewers. Published output is a
standalone static site, so serving and deploying it requires no npm install,
build step, application credentials, or backend. The tutorial is authored with
Astro Starlight, and its generated pages are committed alongside the other pages.
Its cream, sage, green, gold, and brown palette comes from
`Keepers/constants/theme.ts`. Public Sans and the logo come from the app's assets.
The site uses darker supporting text and green buttons for readable contrast.

## Preview locally

From the repository root:

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory site/public
```

Open <http://localhost:8080>. Use a server rather than opening HTML files directly:
asset and navigation URLs are relative to the domain root.

## Edit the pages

| File | Content |
| --- | --- |
| `public/index.html` | About / landing page |
| `public/about.css` | About layout and static screenshot frames |
| `public/team/index.html` | Team profiles |
| `tutorial-docs/src/content/docs/` | Starlight tutorial source, including written topics, animated tours, and FAQs |
| `tutorial-docs/src/components/` | Keepers header, footer, fixed light theme, and legacy section links |
| `tutorial-docs/src/styles/custom.css` | Keepers colors and typography for the Starlight layout |
| `public/tutorial/` | Generated Starlight pages and search index; rebuild from `tutorial-docs` |
| `public/terms/index.html` | Public Terms of Service; text matches `Keepers/constants/termsOfService.ts` |
| `public/tutorial/player/` | Prebuilt app tutorials and preview runtime; regenerate rather than edit |
| `public/styles.css` | Shared layout, typography, and responsive styles |
| `public/motion.css` | Background animation control shared with Starlight |
| `public/images/` | Keepers branding; add real headshots and screenshots here |
| `public/fonts/` | Self-hosted Public Sans fonts and their license |

Navigation and footer markup are repeated in the About, Team, and Terms HTML
files. The tutorial uses matching links in its Starlight Header and Footer
components. Update these sources together when changing shared links.
Keep the public terms text and last
updated date aligned with `Keepers/constants/termsOfService.ts` when terms change.
The animated tours embed the app's
actual `Tutorial`, demo components, and `TUTORIALS` step definitions. They include
the same fonts, icons, animations, navigation, and finish labels. The player
needs JavaScript; the written guide and other pages work without it.

### Rebuild the Starlight tutorial

```powershell
cd site/tutorial-docs
npm ci
npm run build
```

Edit the MDX files under `src/content/docs/`. Starlight generates grouped sidebar
navigation, previous/next links, a mobile menu, and a Pagefind search index.
Nine pages balance focused topics with related tasks: overview, getting started,
walkthroughs, saved items and shopping, price alerts, style map, Style Wraps,
settings and requests, and common questions. Written pages show the instructions
directly, with no redundant section-link list or right sidebar. The walkthrough page
lets readers switch between the three existing Expo tutorials.
The docs use the site's Public Sans fonts and light palette. Legacy links such
as `/tutorial/#history` open the corresponding written topic.

Each task guide section includes a screenshot of the production app components
with sample data. `GuideScreenshot.astro` selects the phone capture below 800px
and the desktop capture at wider sizes. Screenshots have no visible captions.
The Common questions page is text only.
The 26 WebP assets in `public/images/tutorial/` are captured at twice the display
resolution, have descriptive alt text, reserve their layout space, and load lazily.
Previous and Next stay in two columns on narrow screens, with compact labels and
spacing so both destinations remain readable.

The build first writes to `tutorial-docs/dist/`, then merges the generated files
into `public/tutorial/`, preserving `public/tutorial/player/`. A check verifies
all nine guide pages, former page redirects, legacy section links, local assets,
search, and the player.
Commit the MDX/configuration changes and regenerated `public/tutorial/` files.
The Cloudflare Pages settings below continue to serve the prebuilt `public` folder.

### Refresh the written guide screenshots

The capture-only project in `tutorial-docs/screenshots/` imports the current app
screens and reuses the preview runtime's sample garments. Its local adapters supply
sample settings, alerts, tags, and shopping searches; no account or backend is
used. The capture bundle is written under the ignored `artifacts/` directory and
is never published. Install the app and tutorial-docs dependencies first.
The shared preview catalog includes nine distinct garment photos. New sample
photo prompts and filenames are recorded in `tutorial-docs/screenshots/CLOTHING.md`.

From `site/tutorial-docs`, run `npm run screenshots:build`, then serve the output
in a separate terminal from the repository root:

```powershell
python -m http.server 8081 --bind 127.0.0.1 --directory artifacts/tutorial-capture/public
```

Start an isolated headless Chrome instance with remote debugging enabled:

```powershell
$captureProfile = Join-Path (Get-Location) 'artifacts/tutorial-capture/chrome-profile'
Start-Process -FilePath 'C:\Program Files\Google\Chrome\Application\chrome.exe' -WindowStyle Hidden -ArgumentList '--headless=new','--remote-debugging-port=9222', ('--user-data-dir="' + $captureProfile + '"')
```

Then run `npm run screenshots:capture` from `site/tutorial-docs`. The script uses
Node's built-in WebSocket client (Node 22+), waits for fonts and images, checks for
browser exceptions, and captures 1280×900 desktop and 390×844 phone layouts.
Review every image, then run `npm run build` to update the pages and search index.
`CAPTURE_ORIGIN` and `CHROME_DEBUG_URL` can override the local server addresses.

### Rebuild the embedded app tutorials and previews

The exported player assets are included in `public/tutorial/player/`, so serving
and deploying the static site still need no build or application credentials.
After changing app tutorial code, regenerate those assets using the app's
installed dependencies:

```powershell
cd Keepers/tutorial-site
$env:EXPO_NO_DOTENV = '1'
npm run build
```

The standalone entry is `Keepers/components/tutorial/SiteTutorials.tsx`. Its
preview mode renders the production Swiper, History, Graph, and Style Wraps screens.
The standalone Metro config supplies sample data and dollar prices with
generated garment photos and the app's bundled graph coordinates. The player
requires no sign-in or backend connection. Commit the regenerated
`site/public/tutorial/player/` assets when changing its shared components or demos.

The About page uses static screenshots from `public/images/tutorial/`, with no
embedded app frames or internal scrolling. Use the written guide screenshot
workflow above to refresh these images; rebuilding the player does not change them.

### Finish team profiles before submission

Four **example slots**, not a confirmed roster, are provided. Add or remove
`article.team-member` elements to match the team. For each person:

- Replace the placeholder name, degree, and project role.
- Replace the biography prompt with **150–250 words** covering degree, affiliations
  (including Keepers), contributions, and interests.
- Replace `.portrait` with an image, for example
  `<img class="headshot" src="/images/member-name.jpg" alt="Portrait of Member Name" width="800" height="600" loading="lazy">`.
  Use a 4:3 crop; the layout alternates portraits on desktop and stacks on mobile.
- Replace the contact placeholder with a real `mailto:` link and optional LinkedIn.
- Remove the "Team profiles are coming soon" notice after all profiles are ready.

The tutorial follows the current source code. Before Demo Day, walk through the
deployed app to confirm its labels and behavior still match. Add current app
screenshots as needed, and compare the separate User Tutorial assignment's rubric
before reusing this for that submission. No production account was created to
author these pages.

## Deploy separately on Cloudflare Pages

Suggested project name: `keepers-capstone`.
Suggested custom domain: `capstone.keepers.fashion`.

The existing app uses `.gitlab-ci.yml` to upload its Expo build. Pushes to `main`
that change only files under `site/` skip that application pipeline. A change to
any other path (including a commit mixing app and site changes) runs the normal
checks and application deployment. Manual runs remain available on the GitLab.com
mirror's `main` branch. The change filter uses `rules:changes:regexp`, supported
in GitLab 19.2 and later.

The separate Git-connected Cloudflare Pages project deploys this folder
independently of the application pipeline.

For a Git-connected Pages project, connect the same supported repository (the
existing GitLab.com mirror can be used) and configure:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | `site` |
| Build command | `exit 0` |
| Build output directory | `public` |
| Build watch include path | `site/*` (matches nested paths too) |
| Build environment variable | `SKIP_DEPENDENCY_INSTALL=true` |

Under **Settings > Variables and Secrets**, add `SKIP_DEPENDENCY_INSTALL` as a
plaintext variable with value `true` for Production and Preview. This skips
Cloudflare's automatic dependency installation before `exit 0`: the static site
has no `package.json` or npm dependencies. If a deployment fails looking for
`site/package.json`, save this variable and retry the deployment.

Alternatively, create a separate Direct Upload Pages project and upload only
`site/public`. Choose Git integration if you want automatic deployment from pushes.
Do not use the existing application's Pages project for this upload.

After checking the new `*.pages.dev` URL, add `capstone.keepers.fashion` under that
project's **Custom domains** and follow Cloudflare's DNS instructions. Keep the
informational pages public; no login or application secrets are needed.

- [Cloudflare monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/)
- [Static HTML deployment](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/)
- [Skip automatic dependency installation](https://developers.cloudflare.com/pages/configuration/build-image/#skip-dependency-install)
- [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
