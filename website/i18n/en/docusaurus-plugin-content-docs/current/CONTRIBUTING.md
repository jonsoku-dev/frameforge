# Contribution Guide {#기여-안내}

Thank you for contributing to Frameforge. This document covers the development environment, verification commands, independent implementation rules, order of creating sample works, commit method, and document location.

## development environment {#개발-환경}

Check [Installation Requirements](docs/install.md#요구-사항) for programs required for development.

```sh
git clone https://github.com/jonsoku-dev/frameforge.git
cd frameforge
npm ci
npm run dev        # 스튜디오 http://127.0.0.1:4317
```

Installation and confirmation by path are in [docs/install.md](docs/install.md).

## confirmation command {#확인-명령}

Pass everything below before sending your changes.

| command | checking |
| --- | --- |
| `npx tsc --noEmit` | TypeScript strict type checking |
| `npm test` | `tests/*.test.tsx` All (Core, Package Oracle Playback, Studio, CLI, Tools) |
| `npm run benchmark` | Replay the reference run value of `compatibility-benchmark.json`. Exit code 1 if there is a difference |
| `npm run build` | Type checking and Vite production builds |
| `npm run lint:video -- <entry.tsx>` | Lint's crystalline work. I rotate every work I change. |
| `claude plugin validate .` | Plugins and marketplace manifests (when you change skills or manifests) |

There is no script called `npm run lint`. There is no code style linter, only a video deterministic linter.

Python scripts have their own checks. If you changed `scripts/assets/`, turn it.

```sh
python3 scripts/assets/art.py --self-check
python3 scripts/assets/score.py --self-check
python3 scripts/assets/sfx.py
```

If you change the renderer, actually render a short section and compare it to the output before changing.

```sh
npm run render -- examples/samples/kit-launch/entry.tsx KitLaunch renders/after.mp4 --frame-range 0-89
node scripts/snapshot-diff.mjs --against renders/before.mp4 renders/after.mp4
```

## Independent Implementation Rules {#독립-구현-규칙}

Frameforge is an independent implementation not affiliated with Remotion. To maintain the public license (MIT), nothing derived from the baseline engine code must be included in the repository. The basis for judgment is [docs/legal/remotion-license-review.md](docs/legal/remotion-license-review.md) and [docs/legal/open-source-audit.md](docs/legal/open-source-audit.md).

**Something you can refer to.**

- Public documentation (API documentation and guides from emotion.dev)
- Public type declaration file (`.d.ts`) included in the npm package
- Input and output obtained by running the npm package as a black box
- What the baseline repository public tests expect (what the tests expect, not the implementation)

**What you shouldn't do.**

- Open the reference engine's implementation file (`.ts`, `.tsx`, `.js` source and bundled `dist/` code) to read, move, or follow line by line.
- Decompile or reverse engineer compositor binaries, FFmpeg dynamic libraries, and Lambda output.
- Putting `remotion` or `@remotion/*` into `package.json`
- Commit the markup string rendered by the baseline engine to the repository. Only the structures and numbers needed for comparison are summarized (`tests/oracle-digest.ts`).

If implementation is blocked, determine the operation with documentation and `.d.ts`, and observe unknown parts through black box execution. If it is not observed, an error will be issued indicating that the function is not supported and written down in the document.

### Rebuild Oracle {#오라클-다시-만들기}

An oracle is an input/output pair recorded by executing a baseline package. The test is an implementation of the repository that runs the same input and compares it to the history.

1. Create an empty folder in repository **outside**. The baseline package is installed only in that folder.

   ```sh
   mkdir -p ~/oracle-scratch && cd ~/oracle-scratch
   npm init -y
   npm install remotion@4.0.537
   ```

   Install necessary packages (`@remotion/paths`, etc.) with the same version. To freeze the tarball, compare sha256 in `npm pack remotion@4.0.537` with `reference.sha256` in `compatibility-benchmark.json`.

2. Write the creation script to that folder. The script only loads public exports, calls them for each input, and logs any return values ​​or error messages thrown. Does not import package internal path.

3. Write the result to `compatibility/<이름>.json` (the math API is `compatibility-benchmark.json`). Put `source` (package and version), `generator` (script name), and `method` (what and how to compare) at the head of the file. Markup is reduced to numbers and structural summaries.

4. Return to storage and play.

   ```sh
   npm test
   npm run benchmark
   ```

5. Creation scripts and scratch folders are not committed.

The standard engine license allows free use for individuals and organizations with three or fewer employees. Verify yourself that the person re-creating Oracle is qualified to do so. No baseline package is required to reproduce an existing oracle in a repository.

## Create sample artwork {#샘플-작품-만들기}

Samples are works that demonstrate engine functionality and catch regressions. The rule is [docs/samples/rules.md](docs/samples/rules.md). No actual companies, products, logos, or figures are used. Your brand must be virtual.

1. Copy the template.

   ```sh
   cp -R examples/samples/_template examples/samples/<slug>
   mv examples/samples/<slug>/template.audio.json examples/samples/<slug>/audio.json
   ```

   Change the component names of `audio.json`, `"slug"`, `Spot.tsx`, and composition ID of `entry.tsx` to match the slug. The replacement list is in `prompt.md` of the template.

2. Write the plan first in `prompt.md`. These are the purpose sentence, the role of colors and fonts that fit the brief, the absolute frame scene table, the sound, and the inspection frame. We first implement representative scenes as real assets and critique them at the transfer size (`skills/frameforge-motion/references/visual-development.md`).
3. Assets are created directly to suit the direction or materials that have permission to be used are used. Motif kits (`import {Cup} from '@/assets'`) and `assets.json` + `npm run art -- examples/samples/<slug>/assets.json` can also be selected if required.
4. Use `Spot.tsx` as the frame function, and add one import line to `examples/samples/index.tsx` and one line `<Composition>`.
5. Creates sound. `npm run score -- examples/samples/<slug>/audio.json`
6. Check.

   ```sh
   npm run lint:video -- examples/samples/<slug>/entry.tsx
   npm run render -- examples/samples/<slug>/entry.tsx <Id> renders/samples/<slug>.mp4
   npm run frame-check -- renders/samples/<slug>.mp4
   node scripts/flash-check.mjs renders/samples/<slug>.mp4
   ```

7. Record the process. `node scripts/process.mjs append examples/samples/<slug> '<json>'`. The record format is [docs/studio/spec.md](docs/studio/spec.md) Section 3 “Process Visibility”.

Render results (`renders/`) and generated sounds and pictures (`public/audio/generated/`, `public/assets/generated/`) are not committed.

## Commit method {#커밋-방식}

Below are the suggested rules. There is no tool to force it into a repository.

- The title is written in the format [Conventional Commits](https://www.conventionalcommits.org/ko/v1.0.0/). Example: `feat(render): add --pipe encoding`, `fix(studio): reject non-loopback Host`, `docs: add uninstall guide`.
- The scope is one of `core`, `packages`, `render`, `studio`, `audio`, `assets`, `cli`, `plugin`, `samples`, or `docs`.
- Each commit contains only one change, and the command confirming that change is written in the body.
- User-visible changes are written on a single line in the next version clause of [CHANGELOG.md](CHANGELOG.md).

## document location {#문서-위치}

| location | content |
| --- | --- |
| `README.md` | First screen. Introduction, Quickstart, Requirements, How to Write |
| `AGENTS.md`, `CLAUDE.md` | agent instructions |
| `docs/install.md`, `docs/uninstall.md`, `docs/manual.md`, `docs/agent-install.md` | Installation and removal |
| `docs/reference/` | API, studio, rendering, inspection, CLI, verification history |
| `docs/guides/` | Planning and production guide |
| `docs/samples/` | Sample Rules and Results |
| `docs/studio/` | Studio design and process documentation protocols |
| `docs/legal/` | License review and pre-release inspection |
| `docs/research/` | investigation records |
| `skills/` | Agent skills. If content overlaps with the human document, fix both. |

The full list is in [docs/README.md](docs/README.md). Adding a new document also adds a line to that list.
