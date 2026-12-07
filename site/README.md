# Keepers capstone website

Public About, Team, and Tutorial pages for reviewers. This is a standalone static
site: no npm install, build step, application credentials, or backend required.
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
| `public/about.css` | About layout and app preview frames |
| `public/team/index.html` | Team profiles |
| `public/tutorial/index.html` | User walkthrough |
| `public/terms/index.html` | Public Terms of Service; text matches `Keepers/constants/termsOfService.ts` |
| `public/tutorial/walkthroughs.js` | Selects which app tutorial the embedded player opens |
| `public/tutorial/walkthroughs.css` | Tutorial picker and embedded player sizing |
| `public/tutorial/player/` | Prebuilt app tutorials and About previews; regenerate rather than edit |
| `public/styles.css` | Shared layout, typography, and responsive styles |
| `public/images/` | Keepers branding; add real headshots and screenshots here |
| `public/fonts/` | Self-hosted Public Sans fonts and their license |

Navigation and footer markup are deliberately repeated in four small HTML files.
Keep the footer identical on all four pages, including each page's own link.
Update all four when changing shared links. Keep the public terms text and last
updated date aligned with `Keepers/constants/termsOfService.ts` when terms change.
The animated tours embed the app's
actual `Tutorial`, demo components, and `TUTORIALS` step definitions. They include
the same fonts, icons, animations, navigation, and finish labels. The player
needs JavaScript; the written guide and other pages work without it.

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

The standalone entry is `Keepers/components/tutorial/SiteTutorials.tsx`. About
previews render the production Swiper, History, Graph, and Style Wraps screens.
The standalone Metro config supplies sample data and dollar prices with
generated garment photos and the app's bundled graph coordinates. The player
requires no sign-in or backend connection. Commit the regenerated
`site/public/tutorial/player/` assets when changing its shared components or demos.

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
