# El abecedario de Penélope

A calm, Spanish-first, offline-capable phonics web app for toddlers and their families, hosted at `penelope.zach.dev`.

What the system must do lives in `REQUIREMENTS.md` and the journeys' acceptance criteria, not here. Don't change
either unilaterally: propose and ask. This file is how we work.

## How we work

Decision-driven development. The domain has a vocabulary of nouns and verbs (`REQUIREMENTS.md` → Terminology), and
every artifact speaks it: requirements, journeys, specs, scenarios and code. Decisions are recorded once, in
`REQUIREMENTS.md`, cited everywhere else, and propagated to everything they touch.

- `/dd-journey` designs a new journey with the user (a design session), says what it must do, and plans its next
  slice.
- **Build** a slice: tests and scenario first, under the conventions below.
- `/dd-review` reviews a branch before it merges: its diff against the criteria, invariants, decisions and specs it
  touches, and its words against Terminology. It proves each bug by running it and proposes fixes, applying them only
  with a yes.
- `/dd-verify` runs a journey and reports where behavior and artifacts disagree, and what's undecided.
- `/dd-decide` records a decision, question or invariant and propagates it everywhere, code included. Given context
  instead (anything from outside that may hold decisions: an edited diagram, a document, an email), it first sorts
  what differs from what's decided.

You propose decisions; the user makes them. When building turns up a rule nobody has decided, don't pick one
silently: use a named placeholder (below), say so, and propose a U#.

## Documents

- `REQUIREMENTS.md`: what is true however the system is used: Terminology, requirements, invariants (I#), the
  Decision Log (D#) and Undecided Questions (U#). One numbering for every journey: a new one takes the next number,
  whichever journey raised it.
- `docs/journeys/<journey>/`: one folder per user journey, each with the same files.
  - `acceptance-criteria.md`: when the journey is done, as Gherkin scenarios in a `gherkin` block per step of the
    journey, each tagged with its criterion's id (`@EX-1`) and the D#s, U#s and I#s it cites. A criterion with several
    cases has a scenario for each, sharing its id.
  - `plan.md`: how the journey is built: the contexts and verbs it uses, the external systems it needs, and its
    slices. A slice is one capability, wired through every part of the system with a scenario that runs it. The first
    is the tracer bullet, the narrowest path a user would recognize; each later one adds one capability. The slices
    still to build are a queue (Next) that grows as running the journey turns up cases.
  - `specs/<nn>-<slice>/spec.md`: a slice's build brief while it's in progress; `/dd-verify` deletes it once Done
    (git keeps it).
  - `runbook.md`: what needs a person to check (a browser, a real iPad, a judgment call). Anything that can be
    scripted is a scenario instead.
- `scenarios/<journey>/<nn>-<slice>.txt`: each slice's journey as harness commands and what they print.
- `notes/`: dated working notes, including `/dd-review` and `/dd-verify` reports. They're disposable: delete one once
  its findings are acted on.
- **Design System (Paper, `D32`):** [penelopes alphabet — Design System](https://app.paper.design/file/01M8HH2FAMMTRZQS9MS0MT4A7X/p-1-0)
  (Paper file ID `01M8HH2FAMMTRZQS9MS0MT4A7X`) is the canonical source of truth for visual design (tokens, typography,
  iconography, Sound Card palettes, component states, and screen layouts). Read exact values via the Paper MCP
  (`get_tokens`, `get_jsx`, `get_computed_styles`) when implementing or changing UI, and keep the Paper canvas in sync
  when visual design changes.

Rules for every document:

- **Cite, don't restate.** Criteria, specs and runbooks point at D#, U# and I#; they never copy a rule's wording. A
  changed decision then changes in one place, plus only the artifacts whose meaning changed.
- **Say what's true now; git keeps the history.** No document records what it used to say. A changed decision is
  rewritten to what holds now, and an open spec is edited to what its slice must now do. The story of a change lives
  in its commit message, which names the ids it touched (see Commits).
- **Nothing lasting lives only in a spec.** A reason, a rule or a cut in scope written there is also a D#, U# or I#,
  or an entry under the plan's Next or Deferred.
- **Ids never move.** A D#, U# or I# number is never reused or renumbered. A resolved question stays as a one-line
  pointer to its decision, and a withdrawn decision keeps its heading as one line (`### D9. Withdrawn: see D14`), so
  an old reference always leads somewhere.
- **Use the vocabulary.** Documents, code and harness commands use Terminology's words and no others. A new word, or a
  change to one, is a decision.

## Commands

Run from `abecedario/`:

```bash
bun run harness                     # interactive domain harness: type help
bun run harness run <file|folder>   # replay scenarios; exits 1 if any prints something else
bun run harness run <…> --write     # accept what they print now (see The harness → Scenarios)
bun run test                        # vitest run (unit tests + every scenario; do not use `bun test`)
bun run typecheck                   # tsc --noEmit
bun run build                       # tsc -b && vite build (production bundle)
bun run test:e2e                    # playwright test (Desktop Chromium, iPad WebKit, phone Chromium)
bun run dev                         # Vite dev server
```

Run `bun run typecheck`, `bun run test`, `bun run build`, and `bun run harness run scenarios` before calling a change done.

## Commits

Git is where history lives, so a commit that records or propagates a decision says so. Its subject starts with the id
and says what now holds; its body says what it resolves or replaces, and which artifacts it changed:

```text
D14: autoplay phoneme on every new view

Replaces earlier no-autoplay rule. Changes EX-2, LF-1,
scenarios/explore-sound-cards/01-browse.txt, src/App.tsx.
```

`git log --grep D14` is then the whole story of a decision.

## Code conventions

Functional DDD: a pure domain core with all I/O at the edges.

**Layout.**

```text
src/
  shared/                 shared kernel: Result, Brand, Now, PlaybackStatus, Activity
  explore/                Explorar Sound Card domain core (catalog, Session, verbs, queries, preferences)
  listen/                 Escuchar y encontrar domain core (Listening Round, autoplay, post-match rules)
  family/                 Para familias domain core (2-second hold gate, letterCase persistence)
  offline/                Offline PWA domain core (Build Manifest, Offline Cache, Range slicing)
  integrations/<system>/  browser adapters & in-memory mocks for external systems (clock, browser-audio, local-storage, page-visibility, randomness, service-worker-cache)
  platform/               web-specific asset resolution
  components/             React UI components
cli/                      the domain harness: session, commands, scenario runner
scenarios/                harness scenario transcripts replayed by Vitest
tests/                    Playwright E2E and accessibility specs
```

**Verbs change, queries tell.** If the caller writes anything after calling a function, it's a verb; if not, it's a
query. A verb can be refused (`Result`); a query can't. A derived noun is never stored: no verb writes it, and
anything that needs it calls its query.

**Names are the vocabulary.** Types, functions, tests, and harness commands use `REQUIREMENTS.md` → Terminology's words
and no others. If code needs a word Terminology doesn't have, propose the term before using it.

**A verb's signature is its contract.** Exported domain verbs and queries declare explicit parameter and return types
and model states as discriminated unions with exhaustive `satisfies never` checks.

**Parse at the edges; don't cast.** Validate external inputs (Local Storage, harness arguments, recording recipes) at
the boundary; avoid `as`, `!`, and `any`.

**Time and randomness come through ports.** Domain logic receives clock (`Now`) and RNG functions rather than calling
`new Date()` or `Math.random()` directly, so scenarios and tests are deterministic.

**Errors.** Verbs and ports return `Result` (`ok` / `err`) instead of throwing. Throw only for programmer errors.

## The harness

A CLI that runs the domain's verbs and queries as commands, against an in-memory mock of every external system
(`cli/world.ts`).

- **Domain commands** (`cli/commands/<context>.ts`) are what users do and see: every Terminology verb and derived-noun
  query has a 1:1 command under its Terminology name (`displayed-symbol`, `displayed-word`, `card-position`,
  `word-position`, `playback-status`), alongside composite `*-status` inspection readouts (`card-status`, `round-status`,
  `family-status`, `cache-status`) that summarize a context's queries together.
- **World commands** (`cli/commands/<system>.ts`) are what the outside world does, played by its mock: time passing
  (`clock advance 2s`), audio failing, storage throwing, or page visibility changing.
- **Mocks** live in `src/integrations/<system>/mock.ts`, start from fixtures in the same folder, and implement the
  ports the domain declares.
- `reset` puts every mock back to its fixtures.

**Scenarios.** A scenario (`scenarios/<journey>/<nn>-<slice>.txt`) is a slice of a journey told as harness commands,
each followed by what it prints, with `#` comments citing the criterion, D#, U# or I# each part shows. Vitest replays
every scenario and fails if any command prints something else.

`bun run harness run … --write` rewrites a scenario's output with what the harness prints now. Use it only when the
new output is what a decision or spec says should happen, and say which; never to make a failing scenario pass.

## Tests

**Tests first.** Write the failing test, run it to see it fail, then implement. Domain tests are given / when / then
on pure functions and need no mocks. Each slice also has a scenario (and Playwright coverage for UI, audio, and a11y).

**Placeholders.** A value or rule that stands in for something undecided is a named constant, commented with the U#
it stands in for.
