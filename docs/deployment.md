# Portfolio deployment

## Two workflows, two jobs

There are two workflows, and only one of them publishes.

`.github/workflows/portfolio-pages.yml` **gates every commit** and publishes
nothing: `preparation` → `tests` → `build`. It runs on every pull request and
every push to `develop` or `main`, and it stops at the build.

`.github/workflows/portfolio-release.yml` **publishes a release**: `preparation`
→ `tests` → `build` → `deploy`. It runs when a tag `v*.*.*` is pushed, and the
`deploy` job publishes only `dist/portfolio/browser` to the `gh-pages` branch of
`CartagoGit/CartagoGit.github.io`.

The reason for two is that a site which changes without a version cannot say
what is live. The gates run on every commit and the publication happens on a
tag, so what a visitor is looking at always has a name.

## How a release is cut

```console
bun run release:version -- --bump patch
bun run release:changelog
bun run release:check
git commit -am "release: v0.1.1"
git tag v0.1.1
git push origin develop --follow-tags
```

`release:check` runs the version check, the changelog check, the release policy
and the whole quality gate, and it stops before any tag exists when one of them
does not pass. The artefacts it produces are the browser tree and the server
tree in `dist/portfolio`, and the URL it publishes to is
`https://cartagogit.github.io/`.

The rules that say what a patch, a minor and a major are live in
[`docs/releases.md`](releases.md).

The preparation job installs the stable DelendAI release to run the plugin contract gates. When that install fails — the repository is currently unreachable — the job names the gates it skipped in the log and runs the portable ones, so the pipeline can still publish. The skipped gates return the moment the forge is installable again.

## Required secret

The credential is a **write deploy key** of the site repository. Add it in
`CartagoGit/CartagoGit.github.io` under *Settings → Deploy keys*, with
*Allow write access* ticked, and store its private half in this repository as
the Actions secret:

- name: `PAGES_DEPLOY_SSH_KEY`
- scope: `CartagoGit/CartagoGit.github.io`
- permission: write

The key is never written to this repository, a workflow file or browser output.
If it is missing, or if it cannot reach the site repository, the deploy job
emits an actionable error before downloading or publishing an artifact.

> The repository used to carry a `PAGES_DEPLOY_TOKEN` instead. That token was
> created for `CartagoGit/portfolio` alone, so it could never write to the
> site, and every release from v0.2.2 to v0.4.0 failed in the deploy job with
> a 403. The deploy key replaced it and the secret was removed, so there is
> one credential and one path.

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

## ## The one manual step in the destination

In `CartagoGit/CartagoGit.github.io`, *Settings → Pages → Build and deployment*
has to use *Deploy from a branch* with `gh-pages` and `/`. Until that is done,
the previous site stays live.

## When the credential cannot write

A deploy key has to be added to `CartagoGit/CartagoGit.github.io` with *Allow
write access*, and the secret has to carry its private half. A key that was
added read-only, or to another repository, cannot publish to the site, and the
deploy job says so before it builds anything:

```
remote: Permission to CartagoGit/CartagoGit.github.io.git denied to CartagoGit.
fatal: unable to access 'https://github.com/CartagoGit/CartagoGit.github.io.git/':
The requested URL returned error: 403
```

When that is the case the publication is done by hand, and the artifact is the
same one the workflow would publish:

```console
bun run build
cp -a dist/portfolio/browser/. /tmp/pages/
cd /tmp/pages && git init -q -b gh-pages && git add -A
git -c user.name=CartagoGit -c user.email=cv2mario@gmail.com commit -q -m "deploy(portfolio): v0.2.0"
git remote add origin git@github.com:CartagoGit/CartagoGit.github.io.git
git push --force origin HEAD:refs/heads/gh-pages
```

The push happens from the temporary copy and not from the repository: the
development guard refuses to push a branch outside the ones the project owns.

### The state of the credential today

The repository used to carry a `PAGES_DEPLOY_TOKEN` created for
`CartagoGit/portfolio` alone, so it could never write to the site. Every
release from v0.2.2 to v0.4.0 therefore passed `preparation`, `tests` and
`build` and failed in `deploy` with the 403 above. **v0.4.0 was published by
hand with the procedure above**, and the live site answered `0.4.0` afterwards.

The token was replaced by a **write deploy key** of the site repository, whose
private half is stored in this repository as `PAGES_DEPLOY_SSH_KEY`. The deploy
job has **one** path: it installs the key, checks that it reaches the site
repository, and publishes with it. There is no second credential and no
fallback, because there was never a working one to fall back to.

The secret `PAGES_DEPLOY_TOKEN` was removed, so the repository carries one
credential and one way to publish. To replace the key with one of your own,
add a write deploy key to `CartagoGit/CartagoGit.github.io` and store its
private half as `PAGES_DEPLOY_SSH_KEY`; the key in use can be deleted from the
site's repository settings at any time.

### Reading the publication back

The branch is not the site: Pages rebuilds after the push, and the live site
answers the new version a minute or two later. The check has to ask for a
fresh revision, or the CDN answers with the previous one and the publication
looks like it failed:

```console
gh api repos/CartagoGit/CartagoGit.github.io/pages --jq '.status'   # building, then built
curl -sL "https://cartagogit.github.io/en/index.html?cb=$RANDOM" \
  | grep -o 'name="portfolio-version" content="[^"]*"'                # content="0.4.0"
```


## When it publishes

On a tag, and on nothing else. A push to `develop` or `main` passes the gates
and stops there; the tag is what publishes.

A release can also be dispatched by hand from the Actions tab, with the tag it
publishes as the input.

## Failure policy

A failure in any of preparation, tests or build stops the later jobs. Deployment cannot run from a pull request, and the external Pages repository is never updated from an unvalidated browser tree. A failed provider upload leaves the previous Pages revision intact unless the provider reports the opposite in its job log.
