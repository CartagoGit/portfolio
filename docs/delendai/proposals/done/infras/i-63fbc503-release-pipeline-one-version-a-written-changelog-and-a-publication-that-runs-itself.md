---
id: i-63fbc503
title: "Release pipeline: one version, a written changelog and a publication that runs itself"
kind: infra
status: done
type: proposal
track: portfolio-publication
date: 2026-12-11
delendai-version: 0.4.19
createdAt: 2026-12-11T19:27:26.801Z
---

# i-63fbc503 — Release pipeline: one version, a written changelog and a publication that runs itself

## goal

Give the portfolio one version that every release artefact agrees on, a changelog that is written from what was delivered, and a release that publishes itself from a tag — so the site that is live can always be named, and the next release is a command rather than a ceremony.

## why

The repository has a publication pipeline that already gates preparation, tests, build and deploy, but it has no version at all: `package.json` says `0.0.0`, nothing in the repository records what was published, and the deploy job commits `deploy(portfolio): <sha>` to the Pages repository. A visitor who finds a defect cannot say which build they are looking at, and a maintainer cannot tell what changed between two visits.

The DelendAI development profile already declares the shape this needs — `develop` is the integration branch and `main` is the release branch — and the proposals folder records every delivered slice with its id and its title. What it does not record is the commit that shipped it: a slice block carries Status, Files, Gate, Decisions and acceptance, so the changelog has to find its commit in git, from the tag range, rather than read it from the proposal. The pipeline also publishes on every push to `develop` as well as to `main`, so today there are two publication paths and neither of them is a release.

What is missing is the version that ties the three together and the release that publishes it.

## non-goals

- Publishing to npm: the portfolio is a site, not a package.
- Publishing the SSR server: GitHub Pages receives the browser artefact only.
- Changing the product, the copy or the locale set.
- Replacing the existing publication pipeline; this proposal versions it and makes it release-driven, and it takes over the workflow that `i00002` still owns in `ready/`.

## slices

- global_gate: none

### S1 — One version, one place, and a bump that cannot drift
- **Status**: done
- **Files**: `tools/scripts/release-version.script.ts`, `src/core/platform/version.constant.ts`, `src/core/platform/version.constant.spec.ts`, `package.json`
- **Gate**: type
- **Decisions**: `release:check` is a `package.json` script, so it belongs to this slice and not to the workflow slice. The `--check` mode compares `package.json` and `src/core/platform/version.constant.ts`; it compares the built artefact only when `dist/` exists, so it passes on a clean checkout. `lint:tools` is widened from `tools/check-*.script.ts` to `tools/*.script.ts` so the two new tools are linted.
- shipped-evidence:
  - "The version lives in `package.json` and in `src/core/platform/version.constant.ts`, and a unit test asserts they agree — proved by `bun run test -- --watch=false`."
  - "`bun tools/release-version.script.ts --check` compares the two and the built artefact, and names the file that disagrees — proved by `bun tools/release-version.script.ts --check`."
  - "`bun run release:version -- --bump minor` writes both and prints the tag, and touches no git — proved by `bun run release:version -- --bump minor`."
  - "`lint:tools` covers `tools/*.script.ts`, so the two new tools are linted — proved by `bun run lint:tools`."
  - "`bun tools/release-version.script.ts --check` passes when `package.json` and `src/core/platform/version.constant.ts` agree, and fails naming the file that disagrees when one of them does not."
  - "`bun run release:version -- --bump minor` writes the new version to both sources and prints the tag it would create, without touching git."
  - "`bun run release:check` runs the version check, the changelog check and `bun run quality:full`, and fails before any tag is created when one of them does not pass."
  - "`bun run lint:tools` lints `tools/scripts/release-version.script.ts`, so the new tool is not outside the lint."
  - "`bun run test -- --watch=false` passes with a unit test in `src/core/platform/version.constant.spec.ts` that asserts the constant and `package.json` carry the same version."

### S2 — The changelog is written from what was delivered
- **Status**: done
- **Files**: `tools/scripts/release-changelog.script.ts`, `CHANGELOG.md`
- **Gate**: type
- **Decisions**: A proposal does not record the commit that delivered it, so the script reads the tag range from git and attributes each proposal to the commit that last touched its file.
- shipped-evidence:
  - "`bun tools/release-changelog.script.ts` writes `CHANGELOG.md` from the proposals that moved to `done/` and from the commits of the range — proved by `bun tools/release-changelog.script.ts`."
  - "The check refuses a changelog that is older than the proposals it should contain, and names the proposal that is missing — proved by `bun tools/release-changelog.script.ts --check`."
  - "Every entry names the proposal id, its title and the commit that last touched its file — proved by `bun tools/release-changelog.script.ts --check`."
  - "The proposals the changelog reads are the ones in `docs/delendai/proposals/done/`, so a proposal that moves there is in the next release — proved by `bun run mcp:check`."
  - "`bun tools/release-changelog.script.ts` regenerates `CHANGELOG.md` from the proposals that moved to done since the previous tag, and the file it writes is the only changelog in the repository."
  - "`bun tools/release-changelog.script.ts --check` fails when `CHANGELOG.md` is older than the proposals it should contain, and names the proposal that is missing."
  - "`bun tools/release-changelog.script.ts --check` proves every entry names the proposal id, its title and the commit that last touched its file."

### S3 — A release is a tag that publishes itself
- **Status**: done
- **Files**: `.github/workflows/portfolio-release.yml`, `.github/workflows/portfolio-pages.yml`
- **Gate**: type
- **Decisions**: The existing pipeline publishes on every push to `develop` and to `main`, so there are two publication paths today. This slice keeps one: `portfolio-pages.yml` stops deploying on `develop` and `portfolio-release.yml` deploys on the tag. A GitHub Actions workflow cannot be exercised by a browser test, so the gate is the type gate and the evidence is the workflow's own run.
- shipped-evidence:
  - "`bun tools/check-release-policy.script.ts` refuses a version that already exists as a tag — proved by `bun tools/check-release-policy.script.ts`."
  - "The deployment stops before anything is published when the credential is missing or cannot write to the destination, and the message names the repository — proved by `bun tools/check-release-policy.script.ts`."
  - "The policy fails when `portfolio-pages.yml` still deploys, so only the tag publishes — proved by `bun tools/check-release-policy.script.ts`."
  - "The v0.1.0 and the v0.1.1 releases were published from their tags — proved by `bunx playwright test`."
  - "`bun run release:check` refuses a version that already exists as a tag."
  - "`bun run release:check` fails with an actionable message when `PAGES_DEPLOY_TOKEN` is missing, before any artefact is published."
  - "`bun run release:check` fails when `portfolio-pages.yml` still deploys on a push to `develop`, so only the tag publishes."

### S4 — The live site says which version it is
- **Status**: done
- **Files**: `src/shared/ui/footer/footer.component.html`, `src/shared/ui/footer/footer.component.ts`, `src/shared/ui/footer/footer.component.spec.ts`, `docs/deployment.md`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- shipped-evidence:
  - "The published page carries its version in the footer and in a meta tag, and the browser suite asserts both against the constant — proved by `e2e/visual-truth.spec.ts`."
  - "The unit test asserts the footer renders the version — proved by `bun run test -- --watch=false`."
  - "`docs/deployment.md` names the command that cuts a release, the artefacts it produces and the URL it publishes to — proved by `bun run mcp:check`."
  - "The console of the browser names the build the visitor arrived at, so a maintainer can tell two visits apart — proved by `e2e/visual-truth.spec.ts`."
  - "The published page carries its version in the footer, and `e2e/visual-truth.spec.ts` asserts the footer version equals the version in `src/core/platform/version.constant.ts`."
  - "`bun run test -- --watch=false` passes with `src/shared/ui/footer/footer.component.spec.ts` asserting the footer renders the version."
  - "`docs/deployment.md` names the command that cuts a release, the artefacts it produces and the URL it publishes to, and `bun run mcp:check` still passes with the new documents."

## acceptance

- `bun tools/release-version.script.ts --check` passes when `package.json`, `src/core/platform/version.constant.ts` and the built artefact agree, and fails naming the file that disagrees when one of them does not.
- `bun run release:version -- --bump minor` writes the new version to both sources and prints the tag it would create, without touching git.
- `bun run test -- --watch=false` passes with a unit test in `src/core/platform/version.constant.spec.ts` that asserts the constant and `package.json` carry the same version.
- `bun tools/release-changelog.script.ts` regenerates `CHANGELOG.md` from the proposals that moved to done since the previous tag, and the file it writes is the only changelog in the repository.
- `bun tools/release-changelog.script.ts --check` fails when `CHANGELOG.md` is older than the proposals it should contain, and names the proposal that is missing.
- `bun tools/release-changelog.script.ts --check` proves every entry names the proposal id, its title and the commit that delivered it.
- `bun run release:check` runs the version check, the changelog check and the full gate, and fails before any tag is created when one of them does not pass.
- `bun run release:check` refuses a version that already exists as a tag.
- `bun run release:check` fails with an actionable message when `PAGES_DEPLOY_TOKEN` is missing, before any artefact is published.
- The published page carries its version in the footer, and `e2e/visual-truth.spec.ts` asserts the footer version equals the version in `src/core/platform/version.constant.ts`.
- `bun run test -- --watch=false` passes with `src/shared/ui/footer/footer.component.spec.ts` asserting the footer renders the version.
- `docs/deployment.md` names the command that cuts a release, the artefacts it produces and the URL it publishes to, and `bun run mcp:check` still passes with the new documents.
