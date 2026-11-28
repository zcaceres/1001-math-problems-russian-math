# Offline PWA: Acceptance Criteria

A Family Member opens El abecedario de Penélope at `penelope.zach.dev` online—and optionally installs it to the Home
Screen—so a Child can reload and use every activity completely offline (including iPad/iOS Safari MP3 playback) while
updates apply quietly on future launches without badges or interruptions. Planned as a domain harness backed by the
Vite production bundle, hand-written Service Worker, and GitHub Pages workflow ([plan](plan.md)).

Rules that hold whichever journey is involved, and the decisions (D#), questions (U#) and invariants (I#) cited here,
are in [`REQUIREMENTS.md`](../../../REQUIREMENTS.md). These criteria say what Family Member and Child can do and see;
they cite rules rather than restate them. The [plan](plan.md) says which slice covers each.

Each criterion is one or more Gherkin scenarios tagged with its id (`@PW-1`) and the decisions, questions and
invariants it cites. Scenarios that share an id make up one criterion.

## Steps

1. **Load and precache.** Opening `penelope.zach.dev` online registers the hand-written Service Worker and atomically precaches every same-origin bundled asset listed in the `Build Manifest`, silently degrading online if Service Worker registration fails or is unsupported.
2. **Install to Home Screen.** The Web App Manifest and Montessori letter-tile PNG icons allow installing *El abecedario de Penélope* (`Abecedario`) as a standalone Home Screen app on iPadOS/iOS and Chromium.
3. **Use completely offline.** With network connectivity offline, `serve asset` answers navigation, fonts, illustrations, and audio—including HTTP `Range` requests for MP3 playback on Safari—entirely from the active `Offline Cache`.
4. **Receive quiet updates and deploy on GitHub Pages.** Pushing to `main` deploys `abecedario/dist` via GitHub Actions to `penelope.zach.dev`; cached devices precache new builds in the background, preserve the active `Offline Cache` on partial failure, and promote the new version quietly on next launch.

## 1. Load and precache

```gherkin
@PW-1 @D10 @D27 @D31 @I3 @I8
Scenario: Build Manifest lists only same-origin bundled assets and installs atomically into an Offline Cache
  Given a production Build Manifest containing HTML, JS, CSS, fonts, SVG illustrations, and MP3 clips
  When install offline cache runs online
  Then every asset in the Build Manifest is stored in a versioned Offline Cache (D10, D27, D31)
  And any cross-origin URL in a Build Manifest is refused (I3, I8)

@PW-2 @D26 @D30
Scenario: Unsupported or failing Service Worker registration degrades silently online
  Given a browser where navigator.serviceWorker is absent or register() rejects
  When Family Member loads the app online
  Then the app opens normally with zero visible error messages, offline badges, or unhandled rejections (D26, D30)
```

## 2. Install to Home Screen

```gherkin
@PW-3 @D29
Scenario: Web App Manifest and PNG icons declare standalone Spanish PWA identity
  Given the production bundle built from abecedario/
  Then index.html links manifest.webmanifest and an apple-touch-icon PNG (D29)
  And manifest.webmanifest declares name "El abecedario de Penélope", short_name "Abecedario", display "standalone", lang "es-419", and theme/background color "#f7f7ef" (D29)
  And PNG icons at 180x180, 192x192, and 512x512 exist in the bundle and match the Montessori letter-tile mark (D29)
```

## 3. Use completely offline

```gherkin
@PW-4 @D10 @D30 @D31 @I3
Scenario: Reloading and exploring while offline serves every asset from the active Offline Cache
  Given Offline Cache v1 is installed and active
  And the network goes offline
  When Child reloads the app and plays phonemes and words in Explorar
  Then serve asset fulfills navigation ("/" -> "index.html"), fonts, illustrations, and MP3 clips with 200 OK from Offline Cache v1 (D10, D30, D31)
  And zero third-party network requests occur (I3)

@PW-5 @D10 @D30 @D31
Scenario: Cached MP3 responses honor HTTP Range requests with 206 Partial Content
  Given Offline Cache v1 is active and contains "audio/m.mp3"
  When Safari sends a Range request "bytes=0-1023" for "audio/m.mp3" while offline
  Then serve asset returns 206 Partial Content with matching Content-Range, Content-Length, Accept-Ranges, and audio/mpeg headers (D30)
  When a client sends an out-of-bounds Range request for "audio/m.mp3"
  Then serve asset returns 416 Range Not Satisfiable (D30)
```

## 4. Receive quiet updates and deploy on GitHub Pages

```gherkin
@PW-6 @D26 @D30 @D31 @I8
Scenario: New Build Manifest installs in the background and activates quietly on next launch
  Given Offline Cache v1 is active
  When install offline cache completes for Build Manifest v2
  Then Offline Cache v1 remains active during the current session with zero update banners or forced reloads (D26)
  When activate offline cache runs for v2 on next launch
  Then Offline Cache v2 becomes active and superseded cache v1 is evicted (D26, D30, D31)

@PW-7 @D30 @I8
Scenario: Partial or offline precache install failure leaves the active Offline Cache untouched
  Given Offline Cache v1 is active
  When install offline cache starts for Build Manifest v2 and a single asset fetch fails or the network drops
  Then installation fails atomically without promoting v2 (D30, I8)
  And Offline Cache v1 remains active and complete (I8)

@PW-8 @D6 @D28
Scenario: GitHub Actions builds, tests, and deploys abecedario/dist to GitHub Pages
  Given the repository workflow at .github/workflows/pages.yml
  Then pushes to main and manual workflow_dispatch run Bun install, tests, production build, and actions/deploy-pages for abecedario/dist (D6, D28)
  And legacy Vercel configuration files (abecedario/vercel.json and .vercelignore) are absent (D28)
```
