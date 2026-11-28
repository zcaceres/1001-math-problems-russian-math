# Runbook: Offline PWA

How a person, or an agent, walks the journey by hand: what needs eyes, a real iPad in Airplane Mode, Home Screen
installation, or GitHub Pages DNS setup. Everything that can be scripted is a scenario, listed below; the
[acceptance criteria](acceptance-criteria.md) each step shows are in brackets.

## Before you start

```bash
cd abecedario
bun install --frozen-lockfile
bun run harness        # interactive domain harness; type help
```

Every external system is mocked in memory and starts from its fixtures; `reset` starts again.

## Scenarios

| Scenario | Shows |
|---|---|
| `scenarios/offline-pwa/01-precache-and-offline.txt` | Atomic precache install, cross-origin refusal, offline 200 & MP3 206/416 Range serving, quiet v2 background install & activation, partial-failure atomicity [PW-1, PW-4, PW-5, PW-6, PW-7] |
| `scenarios/offline-pwa/02-manifest-and-icons.txt` | Offline serving of `manifest.webmanifest` and Montessori letter-tile PNG icons with `application/manifest+json` and `image/png` content types [PW-3, PW-4] |

```bash
bun run harness run scenarios/offline-pwa
```

## By hand (physical iPad Safari & `penelope.zach.dev`)

### 1. GitHub Pages & custom domain setup (`penelope.zach.dev`)

1. In GitHub repo Settings → **Pages**, set Source to **GitHub Actions** and Custom domain to `penelope.zach.dev` (enable Enforce HTTPS once provisioned). [PW-8]
2. In `zach.dev` DNS, ensure a `CNAME` record points `penelope` → `zcaceres.github.io`. [PW-8]
3. Merge to `main` (or trigger `.github/workflows/pages.yml` via `workflow_dispatch`) and verify `https://penelope.zach.dev` loads cleanly over HTTPS. [PW-8]

### 2. Install to iPad Home Screen

1. Open `https://penelope.zach.dev` in Safari on a physical iPad, tap Share → **Add to Home Screen**.
   - Icon shows the warm Montessori letter-tile mark (`p`) and defaults to `"Abecedario"` (or `"El abecedario de Penélope"`). [PW-3]
2. Launch from the Home Screen icon.
   - Opens standalone without Safari browser chrome and fills the viewport cleanly. [PW-3]

### 3. Verify Airplane Mode offline playback

1. Wait a few seconds after first load, enable **Airplane Mode**, force-close the Home Screen app, and relaunch it.
   - Opening screen appears immediately; tapping "Entrar" plays `a.mp3` aloud offline. [PW-4, PW-5]
2. Browse both *Las vocales* and *Primeras consonantes*, tap symbols and illustrations, and play a round of *Escuchar y encontrar*.
   - Every font, SVG illustration, and MP3 clip (including Safari byte-Range requests) loads and plays with zero broken assets and zero offline banners. [PW-2, PW-4, PW-5]

### 4. Verify quiet updates

1. Turn Wi-Fi back on after a new deployment ships to `penelope.zach.dev` and open the app.
   - No update popup interrupts the session; closing and reopening picks up the new build cleanly. [PW-6]
