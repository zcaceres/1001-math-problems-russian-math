# Offline PWA: Plan

How the journey is built, slice by slice. What it must do is in its
[acceptance criteria](acceptance-criteria.md); decisions (D#) and questions (U#) are in
[`REQUIREMENTS.md`](../../../REQUIREMENTS.md).

## Sources

The designs, flows, tickets and documents behind this journey, from its design session.

- [REQUIREMENTS.md](../../../REQUIREMENTS.md): `D6`, `D10`, `D26`–`D32`, `I3`, `I8`.
- [Paper Design System — penelopes alphabet](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0): canonical visual design system and Montessori `p` letter-tile brand mark (`D29`, `D32`).
- `~/claudem-ipsum/.github/workflows/pages.yml` and `~/spotify-cli/.github/workflows/docs.yml`: reference GitHub Actions Pages workflows using `oven-sh/setup-bun@v2`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`.
- [index.html](../../../index.html), [vite.config.ts](../../../vite.config.ts), and [public/favicon.svg](../../../public/favicon.svg): existing app entry, Vite config, and Montessori letter-tile mark.

## Shape

A Family Member opens El abecedario de Penélope at `penelope.zach.dev` online. In the background—with no offline
badges or prompts—the hand-written Service Worker registers and atomically precaches every same-origin bundled asset
listed in the build-time `Build Manifest` (HTML, JS, CSS, fonts, SVG illustrations, and MP3 clips). Optionally, the
Family Member adds *Abecedario* to the iPad/iPhone Home Screen using the standalone Web App Manifest and Montessori
letter-tile PNG icons. When the device goes offline (e.g., on a flight), reloading and playing any activity is served completely from
the active `Offline Cache`, including proper `206 Partial Content` byte-Range slicing for MP3 playback in iOS Safari.
When new commits reach `main`, `.github/workflows/pages.yml` tests, builds, and deploys `abecedario/dist` to GitHub
Pages; cached devices precache the new `Build Manifest` quietly in the background (leaving the old cache untouched if
a download fails) and promote it on the next launch.

## Contexts, verbs and queries

Where this journey lives in the code. Each noun is a type in the context's `nouns.ts`. Each verb is a function in its
`verbs.ts`, each with a harness command of the same name.

| Context | Nouns | Verbs | Queries | Harness commands |
|---|---|---|---|---|
| `src/offline/` | `CacheVersion`, `BuildManifest`, `OfflineCache`, `CachedAsset`, `ActivateResult`, `ServedAsset` | `installOfflineCache`, `activateOfflineCache`, `serveAsset` | *(none)* | `install-offline-cache`, `activate-offline-cache`, `serve-asset`, `cache-status` |

## External systems

Every system outside ours is mocked in `src/integrations/<system>/`; world commands make it do what the journey needs.

| System | What we need from it | World commands |
|---|---|---|
| `service-worker-cache` | store versioned `OfflineCache` snapshots, track active version, simulate online/offline network and per-asset fetch failures during precaching | `sw-net online`, `sw-net offline`, `sw-net fail-asset <path>` |
| `github-pages` | host `abecedario/dist` at `penelope.zach.dev` via `.github/workflows/pages.yml` (verified via workflow checks & by-hand runbook) | *(CI / by hand)* |

## Slices

Each slice is one capability, wired through every part of the system (domain core, ports, mocks, harness commands,
scenario, build output, and Playwright verification). The first is the **tracer bullet**.

### Done

1. **01-precache-and-offline (tracer bullet).** Pure `src/offline/` domain core (`installOfflineCache`, `activateOfflineCache`, `serveAsset` + HTTP `Range` slicing), in-memory `service-worker-cache` mock & CLI harness commands, build-time Vite precache manifest plugin, hand-written `public/sw.js`, silent registration in `src/main.tsx`, and Playwright offline reload + audio playback test. Covers PW-1, PW-2, PW-4, PW-5, PW-6, PW-7.
   (`scenarios/offline-pwa/01-precache-and-offline.txt`)
2. **02-manifest-and-icons.** Standalone `public/manifest.webmanifest` (`El abecedario de Penélope`, `Abecedario`, `es-419`, `#f7f7ef`), Montessori letter-tile brand mark across UI and `favicon.svg`, generated PNG icons (`180×180` `apple-touch-icon`, `192×192`, `512×512`, `512×512` maskable), `index.html` links, offline mock MIME types, and manifest/icon validation tests. Covers PW-3.
   (`scenarios/offline-pwa/02-manifest-and-icons.txt`)
3. **03-github-pages-deploy.** `.github/workflows/pages.yml` (Bun + Node 22 + typecheck + tests + build + `actions/deploy-pages` serving `abecedario/dist`), removal of legacy `abecedario/vercel.json` and root `.vercelignore`, deployment verification tests (`src/offline/deploy.test.ts`), and `penelope.zach.dev` DNS/GitHub Pages runbook steps. Covers PW-8.

### Next

*(All planned slices are done.)*

## Deferred

- **Native iPad / iOS app wrapper** (Capacitor / SwiftUI): deferred per `D6`.
- **Visible offline readiness or update prompt UI**: explicitly out of scope per `D26`.
