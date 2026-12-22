# Releases

The site changes only when a version is cut, and a version publishes itself.
This document says what each kind of version means here, so the decision is
never a judgement call.

## The rule

**Everything that changes what a visitor sees gets a version before the session
ends.** A fix that ships without a version is a fix that is not live: the push
pipeline gates every commit and publishes nothing, so the site would keep
serving the build from before the fix.

The corollary is the one that matters when a defect is found: the fix is not
finished when it passes its tests, it is finished when it is released.

## The three levels

| Level | From → to | What it means |
| --- | --- | --- |
| **patch** | `0.1.0 → 0.1.1` | Something was wrong and is now right. Nothing a visitor could point at as new. |
| **minor** | `0.1.0 → 0.2.0` | Something a visitor can see that was not there before. |
| **major** | `0.9.0 → 1.0.0` | Something that was there is gone, or the site is used differently. |

### patch — a defect is fixed

Cut a patch when the change repairs behaviour that was supposed to work:

- a tile that did not load, a control that did nothing, a link that went nowhere;
- a text that was wrong, in one locale or in all of them;
- a gate, a test or a workflow that was broken;
- a page that took too long, or a tile that held memory it no longer needed;
- a defect in the layout at one width, or in one theme;
- documentation, comments, or a proposal that records what was done.

A patch never adds a route, never adds a project, never changes what a section
is for. If the change makes a visitor say "this is new", it is not a patch.

### minor — something is added

Cut a minor when a visitor sees something that did not exist before:

- a new example in a laboratory tile, a new game, a new scene;
- a new project in Work, or a new section on a page;
- a section that behaves in a way it did not before, such as controls that move
  into the title row;
- a new locale, or a new capability in the pipeline;
- a visual change that is meant to be noticed.

### major — something breaks

Cut a major when what was there stops being there, or stops working the way it
did:

- a route, a project or a locale is removed;
- a URL that was bookmarked stops resolving;
- the deployment contract changes: the published branch, the artefact layout or
  the host;
- the repository's own rules change in a way that invalidates a recorded
  decision.

**`1.0.0` has one meaning in this project**: the work that is still pending is
done. Today that is the Phaser examples, the Monaco samples, the memory
collector of the laboratory, the composition proposal and the release pipeline
itself. Until then the site is `0.x`, which says exactly what it is: live,
useful, and still changing shape.

## The credential, and the failure it causes

The publication writes to `CartagoGit/CartagoGit.github.io` with the token
`PAGES_DEPLOY_TOKEN`. A fine-grained token has to name **the repository of the
site**, not the repository of the code: a token created for
`CartagoGit/portfolio` alone cannot publish to the site, and the deployment
stops with `403 Permission to CartagoGit/CartagoGit.github.io.git denied`.

The release job checks the token against the destination before it builds
anything, and says which repository is missing.

While the token is being fixed, the publication can be made by hand from a
release commit:

```console
bun run build
cp -a dist/portfolio/browser/. /tmp/pages/
cd /tmp/pages && git init -q -b gh-pages && git add -A
git -c user.name=CartagoGit -c user.email=cv2mario@gmail.com commit -q -m "deploy(portfolio): v0.1.0"
git remote add origin git@github.com:CartagoGit/CartagoGit.github.io.git
git push --force origin HEAD:refs/heads/gh-pages
```

## How a release is cut

```console
bun run release:version -- --bump patch     # or minor, or major
bun run release:changelog
bun run release:check
```

`release:check` runs the version check, the changelog check, the release policy
and the full quality gate, and it stops before any tag exists when one of them
does not pass. Then:

```console
git add package.json src/core/platform/version.constant.ts CHANGELOG.md
git commit -m "release: v0.1.1"
git tag v0.1.1
git push origin develop --follow-tags
```

The tag is the trigger. `.github/workflows/portfolio-release.yml` runs
preparation, tests and build on the tagged commit and publishes the browser
artefact to `gh-pages`. Nothing else publishes: the push pipeline gates commits
and stops at the build.

## What a release guarantees

- The tag and `package.json` agree; the workflow refuses to publish otherwise.
- The artefact answers at the root and carries its own version, so the live
  page can name the build it is.
- The changelog lists what was delivered, including the changes no proposal
  claims.
- The version in the footer of the live site is the version of the tag.
- Every gate passed on the tagged commit: lint, types, the unit suite, the
  browser suite and the production build.

## When a gate fails

The release stops and publishes nothing. The previous version stays live, and
the run says which gate failed and why. Two gates have bitten this repository
and both are worth knowing:

- **The browser suite is slow under load.** The containment test visits eighty
  routes, and the panels that mount on reaching the viewport need the page
  walked to its end. The walk is asked for explicitly now, because paying for
  it on every visit took three hundred seconds of a four-minute budget.
- **A test that reads a painted surface is a test that depends on the machine.**
  The editor's theme is read from the CSS variable Monaco publishes, not from
  the painted colour, because a machine under load may not paint a frame for a
  long time. The variable is set the moment the theme is applied.

## What it does not guarantee

- That the deployment credential exists. A release without `PAGES_DEPLOY_TOKEN`
  stops before publishing anything and says so.
- That the site is finished. A version is a name for a state, not a claim about
  it.
