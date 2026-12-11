---
id: f00007
title: "Work, Approach and the shell: a new featured project, an approach layout that holds its height and a clearer navigation"
kind: feat
status: ready
type: proposal
track: portfolio-experience
date: 2026-12-08
---

# f00007 — Work, Approach and the shell: a new featured project, an approach layout that holds its height and a clearer navigation

## goal

Add the seventh project — Yampdf — as a featured project in the third
position, lay the project grid out two by two with the odd last card
centred, and repeat both decisions in the home page's featured-project
badges. Make the approach page's left panel own the full height of the
right one, let the selected option take the room the other options leave, and
keep the interaction panel at one fixed height. Repair the two visual defects
in the operation and delivery playgrounds, give the professional-experience
section a visual representation for each of its four points, and move the
Demos entry in the header so it sits between Projects and the Lab.

## why

The work grid currently reads as an ordered list rather than a set of
projects. With seven projects the grid has to answer "how does this read?",
and a ragged last row that hugs the left edge looks like a mistake. Centring
the odd card is the honest arrangement for a two-column grid. The same
problem exists on the home page, where the featured-project badges are the
first thing a visitor reads about the work.

The approach page has a layout that changes height with its content. The
left panel of capability options is shorter than the right panel, so the
right panel floats with empty space under it. When an option is selected it
expands, and the two panels then disagree about their height again, so the
page jumps. The interaction panel also changes height per option, which
means the visitor sees a different layout every time they switch. A page
whose purpose is to explain six ways of working should hold still and let the
content change inside a stable frame.

Two playground details are visibly wrong and were reported directly. In the
operation and design scene — the `INPUT / MODEL / VERIFY / SHIP` flow — the
step labels do not take the height of the button beside them, and a set of
vertical rules of another colour shows up in the middle of the panel. In the
mobile delivery scene there is only one arrangement of the three viewports,
side by side; the visitor asked for the three portrait phone viewports as
well, laid out as three stacked rows that share the width the horizontal
arrangement uses jointly and the height the panel allows.

The professional-experience section is the only part of the approach page
that is pure text: four points about complex delivery with no representation
at all, while the rest of the site is interactive and animated. It reads as
an unfinished block.

The header order also misleads: Demos sits penultimate, between the Lab and
whatever closes the list, so a visitor scanning the navigation finds the
showcase and the experiments far apart from the projects they are evidence
for.

## why this design

The project order is domain data, so adding Yampdf is a data change with one
ordering rule, not a template change. The grid owns the two-column layout and
centres a trailing odd card with the same mechanism it uses for the full
rows, so the arrangement is one rule rather than a special case.

The approach page gets an explicit height contract: the left column and the
right column share one row and one height; the option list distributes that
height over its items with the selected item taking the remaining space;
and the interaction panel has a fixed height, so switching options changes
the content and never the frame. The column heights are content-driven, not
hard-coded, so the page still fits a 390 px viewport.

The playground defects are fixed where they come from. The flow scene's steps
are a grid whose rows are sized by their content and whose connector is one
token-coloured element rather than a set of rules with their own colour. The
mobile scene becomes two named arrangements — the three widths side by side
and the three phones stacked — sharing the same device preview.

The professional-experience section gets the same visual language as the rest
of the site: one interactive representation per point, with the shared card
and motion primitives.

The header order becomes part of the route metadata rather than a hand-ordered
array, so the navigation and the router cannot disagree.

## non-goals

- Changing the copy, the wording or the claim of any project.
- Publishing Yampdf's private code, data or client information.
- Redesigning the header or the approach page's visual identity.
- Touching the Demos panels; `f00005` and `f00006` own them.

## architecture

- `src/domain/data.constant.ts` — the project list, the ordering rule and the
  featured-project badges.
- `src/pages/work/work.page.scss` — the two-column grid and the centred
  trailing card.
- `src/pages/home/profile-links/` — the featured-project badges, sharing the
  ordering and the centring rule with the work grid.
- `src/pages/approach/approach.page.scss` — the shared column height, the
  distributed option list and the fixed interaction panel.
- `src/pages/approach/approach.page.html` — the flow scene's grid and the
  mobile scene's two arrangements.
- `src/shared/ui/header/` and `src/core/platform/routing.helper.ts` — the
  navigation order derived from the routes.

## slices

- global_gate: lint + typecheck + all tests + production/SSR build + responsive browser audit

### S1 — Yampdf joins the projects in third position
- **Status**: pending
- **Files**: `src/domain/data.constant.ts`, `src/domain/types.interface.ts`, `src/domain/data.constant.spec.ts`, `src/pages/work/work.page.ts`, `src/pages/work/work.page.html`, `src/pages/work/work.page.spec.ts`, `src/pages/home/profile-links/**`, `src/pages/home/home.page.spec.ts`, `public/images/projects/**`, `public/icons/projects/**`, `src/lang/**`
- **Gate**: e2e
- acceptance:
  - "Yampdf appears in the third position of the work grid, and QuickModel, Print CV, Steam Keys and Keyer move down one place each."
  - "Yampdf carries its own mark, its own status, its own stack and its own verified destinations; it does not reuse another project's identity."
  - "Yampdf is a featured project in the home page's badges, in the same third position."
  - "The badge order and the work grid order come from one source, so they cannot disagree."
  - "Every destination Yampdf exposes is a real public URL."
  - "Named browser evidence reads the order of the work grid and of the home badges and asserts Yampdf is third in both."

### S2 — The project grid is two by two with a centred last card
- **Status**: pending
- **Files**: `src/pages/work/work.page.scss`, `src/pages/work/work.page.html`, `src/pages/work/work.page.spec.ts`, `src/pages/home/profile-links/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The work grid lays the projects out two per row at every width that shows two columns."
  - "With an odd number of projects the last card is centred in its row, not left-aligned."
  - "The home page's featured-project badges use the same two-per-row arrangement and the same centred last badge."
  - "The cards keep their equal height within a row, and the centred card is the same size as the others."
  - "The arrangement holds at 1280 px, 1024 px, 768 px and 390 px, with no horizontal overflow at any of them."
  - "Named browser evidence measures the bounding boxes of the cards and asserts the trailing card is horizontally centred in its row."

### S3 — The approach page holds one height
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.scss`, `src/pages/approach/approach.page.html`, `src/pages/approach/approach.page.ts`, `src/pages/approach/approach.page.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The left option panel and the right detail panel occupy the same height, from the same top to the same bottom."
  - "The selected option takes the space the remaining options leave at their standard height, so the option buttons keep their current size and the selected one fills the rest."
  - "The option list distributes its height across the items instead of leaving empty space at the bottom."
  - "The interaction panel keeps one fixed height for every option, so switching options never changes the page height."
  - "Switching between the six options never moves the footer of the page."
  - "The whole arrangement still fits at 390 px without horizontal overflow."
  - "Named browser evidence measures both panels' heights for every option and asserts they are equal and that the page height does not change between options."

### S4 — The flow scene's steps match the button and lose the stray rules
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.scss`, `src/pages/approach/approach.page.html`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The `INPUT / MODEL / VERIFY / SHIP` steps take the same height as the button beside them, so the row reads as one line."
  - "The vertical rules in the middle of the panel are gone; the connector between the steps is one element in the token colour."
  - "The step labels stay legible and stay in their own colour in every theme."
  - "Named browser evidence measures the step row and the button and asserts they share a height, and asserts no element in the panel paints a rule of another colour."

### S5 — The mobile delivery scene also shows the portrait viewports
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.ts`, `src/pages/approach/approach.page.html`, `src/pages/approach/approach.page.scss`, `src/pages/approach/approach.page.spec.ts`, `src/lang/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The mobile scene offers the three widths side by side and, as a second named arrangement, the three portrait phone viewports stacked."
  - "The three stacked rows share the joint width the horizontal arrangement uses, and together they take the height the panel allows."
  - "The three rows have the same height among themselves, so the arrangement reads as three equal rows."
  - "The device preview shows the selected arrangement at the size described, next to the arrangement's controls."
  - "Both arrangements are reachable with the keyboard and with a pointer, and both have an accessible name."
  - "Named browser evidence switches to the portrait arrangement and measures the three rows' widths, heights and positions."

### S6 — The professional-experience section gets one representation per point
- **Status**: pending
- **Files**: `src/pages/approach/approach.page.html`, `src/pages/approach/approach.page.scss`, `src/pages/approach/approach.page.ts`, `src/pages/approach/approach.page.spec.ts`, `src/lang/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "Each of the four professional-experience points has its own visual representation, animated and interactive, in the visual language of the rest of the site."
  - "The four representations are role permissions, web and Android delivery, resilient forms and scalable architecture and testing; each one shows what it means rather than repeating its sentence."
  - "The representations share the card and motion primitives the site already uses, so they do not introduce a new visual language."
  - "Every representation is keyboard reachable, respects reduced motion and keeps its own accessible name."
  - "The section's copy is unchanged."
  - "Named browser evidence proves the four representations exist, differ from each other and respond to input."

### S7 — The header puts Demos between Projects and the Lab
- **Status**: pending
- **Files**: `src/shared/ui/header/header.component.ts`, `src/shared/ui/header/header.component.html`, `src/shared/ui/header/header.component.spec.ts`, `src/core/platform/routing.helper.ts`, `src/core/platform/routing.helper.spec.ts`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- acceptance:
  - "The navigation order is Projects, Demos, Lab, and the rest of the entries keep their relative order."
  - "The order comes from the route metadata, so the navigation and the router cannot disagree."
  - "The order holds at desktop and at 390 px, and the mobile navigation shows the same order."
  - "Every entry keeps its current label, destination and active state."
  - "Named browser evidence reads the navigation labels in order and asserts Demos sits immediately after Projects."

### S8 — The home page puts Demos next after Projects
- **Status**: pending
- **DependsOn**: [S1, S2, S3, S4, S5, S6, S7]
- **Files**: `src/pages/home/home-intro/home-intro.component.ts`, `src/pages/home/home-intro/home-intro.component.html`, `src/pages/home/home-intro/home-intro.component.scss`, `src/pages/home/home-intro/home-intro.component.spec.ts`, `src/core/platform/routing.helper.ts`, `src/lang/**`, `e2e/visual-truth.spec.ts`
- **Gate**: e2e
- **Decisions**: none
- acceptance:
  - "The home page's own entries list Projects, Demos and then the rest, in the order the route metadata declares."
  - "The order comes from `src/core/platform/routing.helper.ts`, so the home page, the header and the router cannot disagree."
  - "Every entry keeps its current label, destination and active state."
  - "The order holds at desktop and at 390 px, with no horizontal overflow at either."
  - "Named browser evidence in `e2e/visual-truth.spec.ts` reads the home page's entries in order and asserts Demos sits immediately after Projects."

## acceptance

- [ ] Yampdf is the third project in the work grid and in the home badges.
- [ ] The project grid is two by two and the odd last card is centred.
- [ ] The approach page's two panels share one height and the interaction panel keeps a fixed height.
- [ ] The flow scene's steps match the button and the stray rules are gone.
- [ ] The mobile scene offers the three portrait viewports stacked as well.
- [ ] Each professional-experience point has its own animated representation.
- [ ] The header puts Demos between Projects and the Lab.
- The home page's own entries list Projects, Demos and then the rest, in the order the route metadata declares.
- The order comes from `src/core/platform/routing.helper.ts`, so the home page, the header and the router cannot disagree.
- Every entry keeps its current label, destination and active state.
- The order holds at desktop and at 390 px, with no horizontal overflow at either.
- Named browser evidence in `e2e/visual-truth.spec.ts` reads the home page's entries in order and asserts Demos sits immediately after Projects.

## risks

- Adding a seventh project changes the work grid's rhythm everywhere it is
  rendered, including the home badges and the monitor's project section.
- A fixed interaction-panel height has to fit the tallest option; if it is too
  short, the content clips, and if too tall, the page has dead space.
- The stacked portrait arrangement has to work at 390 px, where the panel is
  already narrow.

## notes

- Every line here comes from a direct report against the running site.
