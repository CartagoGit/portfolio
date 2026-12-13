# Portfolio deployment

## Pipeline order

The workflow in `.github/workflows/portfolio-pages.yml` has four dependent jobs:

1. `preparation` — locked Bun install, filename convention, root pages, DelendAI configuration/content and local plugin contract.
2. `tests` — strict lint, app/E2E TypeScript, Angular unit/integration tests and Playwright browser regressions.
3. `build` — production browser + SSR output and a named artifact containing `dist/portfolio`.
4. `deploy` — publishes only `dist/portfolio/browser` to `CartagoGit/CartagoGit.github.io` after every previous job passes.

Pull requests run through `build` but never deploy. Pushes to `develop` or `main`, and manual dispatches, can reach `deploy`.

The preparation job installs the stable DelendAI release to run the plugin contract gates. When that install fails — the repository is currently unreachable — the job names the gates it skipped in the log and runs the portable ones, so the pipeline can still publish. The skipped gates return the moment the forge is installable again.

## Required secret

Create a fine-grained GitHub personal access token with **Contents: read and write** access to `CartagoGit/CartagoGit.github.io`. Store it in this repository as the Actions secret:

- name: `PAGES_DEPLOY_TOKEN`
- scope: `CartagoGit/CartagoGit.github.io`
- permission: repository contents — read/write

The token is never written to this repository, a workflow file or browser output. If it is missing, the deploy job emits an actionable error before downloading or publishing an artifact.

## Local reproduction

```bash
bun install --frozen-lockfile
bun run ci:prepare
bun run ci:test
bun run ci:build
```

`ci:test` starts its own Angular server through Playwright. The production browser tree is `dist/portfolio/browser`; the Node/SSR tree remains `dist/portfolio/server` for server verification and diagnostics.

## Target repository

The external destination is the `gh-pages` branch of `CartagoGit/CartagoGit.github.io`. The action publishes at the branch root, disables Jekyll and creates `.nojekyll` in the browser artifact. The portfolio therefore deploys at `https://cartagogit.github.io/` without a subpath/base-href rewrite.

The publication never goes to `main`. That repository builds its Pages site from a workflow, and an orphan push to `main` would delete that workflow together with the previous site — leaving a site nothing can update. Publishing a branch changes nothing a visitor can see until Pages is pointed at it, and the previous site stays in `main` until it is deleted on purpose.

## What the artifact answers

`dist/portfolio/browser` carries 160 prerendered pages, one per locale and route, and the two files a static host needs at the root:

- `index.html` sends the visitor to the language they already prefer — the stored choice, the cookie the server reads, then the browser's own list — and keeps the query and the fragment. It works without JavaScript;
- `404.html` does **not** redirect: a mistyped address is reported as missing, next to every home the site has.

The build job fails the artifact when either is missing, because a static host answers `/` with `index.html` and the prerender emits none. `bun tools/check-root-pages.script.ts` keeps the copied locale list, the storage key and the cookie name from drifting away from the application.

## The one manual step in the destination

In `CartagoGit/CartagoGit.github.io`, *Settings → Pages → Build and deployment* has to use *Deploy from a branch* with `gh-pages` and `/`. Until that is done, the previous site stays live.

## When it publishes

On every push to `develop` and to `main`, and on a manual dispatch. The release proposal `i-63fbc503` turns that into a tag, so that what is live can always be named.

## Failure policy

A failure in any of preparation, tests or build stops the later jobs. Deployment cannot run from a pull request, and the external Pages repository is never updated from an unvalidated browser tree. A failed provider upload leaves the previous Pages revision intact unless the provider reports the opposite in its job log.
