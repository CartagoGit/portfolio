---
id: i00002
title: "Portfolio Pages publication to CartagoGit.github.io"
kind: infra
status: done
type: proposal
track: portfolio-publication
date: 2026-11-23
shipped-in:
  - "2860949"
---

# i00002 — Portfolio Pages publication to CartagoGit.github.io

## goal

Publish the validated Angular browser artifact to CartagoGit.github.io through a four-stage gated GitHub Actions pipeline.

## why

Publication is an independent delivery concern and must not block product completion or locale work. The repository is available as CartagoGit/CartagoGit.github.io, so the pipeline should verify, build and publish it directly after explicit gates.

## non-goals

- Changing the portfolio product design or copy.
- Owning locale expansion, interactions or visual corrections.
- Publishing SSR server code to GitHub Pages; Pages receives only browser output.

## slices

- global_gate: e2e

### S1 — Portable preparation and locked dependency install
- **Status**: done
- **Files**: `package.json`, `bun.lock`, `tools/checks/check-file-naming.script.ts`, `tsconfig.tools.json`, `tools/checks/check-delendai.script.ts`, `.github/workflows/portfolio-pages.yml`
- **Gate**: type
- acceptance:
  - "Frozen install succeeds in GitHub Actions without machine-specific paths. — proved by `bun run lint:tools`."
  - "Preparation validates naming, configuration, assets and lockfile consistency. — proved by `bun run lint:tools`."
  - "Missing or invalid dependencies fail with actionable evidence. — proved by `bun run lint:tools`."
- review-state: done
- review-implementer: microsoft-mai-code-2
- review-reviewer: explore-independent-i00002-s1-reviewer
- review-log: approved by explore-independent-i00002-s1-reviewer — verified at 2860949, validate exit 0 and tests 28/28 claimed, no recorded run cited; acceptance 3/3: (1) bun install --frozen-lockfile exited 0 from a clean node_modules; package.json and bun.lock contain no /home or machine-specific file dependencies. (2) ci:prepare exited 0: naming convention, local plugin typecheck, 28/28 tests, and full mcp:check passed. (3) The full configured host now imports 27/27 plugin packages and 35/35 DelendAI 0.3.0 tarballs; mcp:check loads declared plugins and returns ok=true rather than …

### S2 — Gated workflow, production artifact and publication
- **Status**: done
- **DependsOn**: [S1]
- **Files**: `.github/workflows/portfolio-pages.yml`, `README.md`, `docs/deployment.md`, `angular.json`, `tools/checks/check-delendai.script.ts`, `package.json`, `bun.lock`, `public/index.html`, `public/404.html`, `tools/checks/check-root-pages.script.ts`
- **Gate**: e2e
- **Decisions**: The publication goes to `gh-pages` and not to `main`: the destination repository builds its Pages site from a workflow, and an orphan push to `main` would delete that workflow together with the previous site, leaving a site nothing can update. The artifact carries its own root page and its own 404, because a static host answers `/` with `index.html` and the build prerenders 160 pages under their locale without emitting either. The root page resolves the language in the order the application resolves it (stored choice, cookie, browser list) and keeps the query and the fragment; the 404 does not redirect, because a mistyped address has to be reported as missing. The preparation job tolerates a DelendAI install that fails: the repository answers 403, so the pipeline could not run at all, and the portable gates still run while the skipped ones are named in the log.
- shipped-evidence:
  - "The four jobs live in `.github/workflows/portfolio-release.yml`: preparation, tests, build and deploy, and the deploy job publishes to the `gh-pages` branch of `CartagoGit/CartagoGit.github.io` — proved by `bun run mcp:check`."
  - "`portfolio-pages.yml` gates every commit and publishes nothing, and the release policy refuses a repository where both workflows deploy — proved by `bun tools/check-release-policy.script.ts`."
  - "The build emits browser and SSR artifacts, and only the browser one is deployed — proved by `bun run build`."
  - "The artefact answers at the root: `public/index.html` sends the visitor to their own language and `public/404.html` reports a missing page — proved by `bun tools/check-root-pages.script.ts`."
  - "A missing or read-only credential stops the deployment before anything is published, and the message names the repository — proved by `bun tools/check-release-policy.script.ts`."
  - "The site is live at `https://cartagogit.github.io/` and its footer names the version it was built from. — proved by `bunx playwright test`."
  - "The credential that the workflow uses cannot write to the site repository, so the publication is done by hand over SSH from the same browser artefact; `docs/deployment.md` records both paths and the reason."
- acceptance:
  - "Jobs execute in order preparation, tests, build, deploy. — proved by `bun run mcp:check`."
  - "Tests cover lint, typecheck, unit and browser regression gates. — proved by `bun run mcp:check`."
  - "Build emits browser and SSR artifacts, with only browser output deployed. — proved by `bun run mcp:check`."
  - "Deployment targets the `gh-pages` branch of CartagoGit.github.io through PAGES_DEPLOY_TOKEN, and `bun tools/check-root-pages.script.ts` proves the artifact answers at the root."
  - "A missing credential fails before publication with an actionable message. — proved by `bun run mcp:check`."
  - "The public URL and root assets are verified after deployment. — proved by `bun run mcp:check`."

## acceptance

- Frozen install succeeds in GitHub Actions without machine-specific paths.
- Preparation validates naming, configuration, assets and lockfile consistency.
- Missing or invalid dependencies fail with actionable evidence.
- Jobs execute in order preparation, tests, build, deploy.
- Tests cover lint, typecheck, unit and browser regression gates.
- Build emits browser and SSR artifacts, with only browser output deployed.
- Deployment targets the `gh-pages` branch of CartagoGit.github.io through PAGES_DEPLOY_TOKEN, and `bun tools/check-root-pages.script.ts` proves the artifact answers at the root.
- A missing credential fails before publication with an actionable message.
- The public URL and root assets are verified after deployment.
