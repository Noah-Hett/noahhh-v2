# Site review: 16 December 2026

A full review of the site on `claude/showcase-structure`, including the uncommitted showcase, cursor and All work changes. It covers:

- loading and UI performance;
- compatibility and accessibility;
- code structure and cleanliness.

Nothing was changed during the review.

The build passes (`tsc -b`, `vite build`, prerender of 10 routes), and the compiler finds no unused locals or parameters.

## Built assets

| Asset | Raw | Gzip | On the home page's first load? |
|---|---|---|---|
| main JS | 410 KB | 135 KB | yes: the only script |
| main CSS | 51 KB | 11 KB | yes: render-blocking |
| opentype.js | 174 KB | 50 KB | no: loaded when the footer is near |
| Project page JS / CSS | 32 / 8 KB | 6 / 2 KB | no |
| All work JS / CSS | 6 / 5 KB | 3 / 2 KB | no: fetched on hover |

What's in the main chunk:

- react-dom and react-router make up most of it.
- `projects.ts` adds about 71 KB of source, because the full content of every project page ships with the home page.
- The footer's morph code adds about 21 KB of source.

## 1. Introduced on this branch: fix before merging

These come from the work in progress, so they belong in this change.

1. **Fields photos load full-size images.**
   - Where: `Showcase.tsx:345`.
   - Problem: all 11 photos load at 1600px into frames about 200–320px tall, with no `srcset`. They load as soon as the section nears the screen, because `loading="lazy"` ignores `clip-path`.
   - Fix: use the `-800` variants, which exist for all of them, with `srcSet` and `sizes`. That saves about 430 KB.
2. **Home now loads all 8 project fonts, up from the 3 selected ones.**
   - Where: `Home.tsx:211-229`.
   - Problem: the 8 fonts total about 405 KB as full TTF/OTF files.
   - Fix:
     - Short term: load only the fonts the first view needs, and load the Recent titles' fonts when the shelf nears.
     - Long term: subset each font to the title glyphs as woff2, at about 5–15 KB each.
3. **Collage photos only work with a mouse.**
   - Where: `ViewMore.tsx:221`.
   - Problem: the cells are `<div onClick>`, so keyboard users can't reach them and screen readers hear nothing. That's acceptable as long as the See all tile remains the real route there. If the photos are meant to be navigation, they should be links.
   - Fix: make them `<Link aria-label={title}>`, and cancel only mouse clicks that come before the cursor label opens. Taps then still do nothing, as decided.
4. **Fields drawers.**
   - Collapsed narrow drawers are still exposed to screen readers. Fix: `inert={!isOpen}` instead of juggling `tabIndex`.
   - On wide screens, tabbing through opens a row, and nothing closes it on blur, so the other rows stay dimmed. Fix: close the row when focus leaves the list.
5. **iOS 16.0–16.1 has no `color-mix()`.**
   - Problem: `--sc-rule` is used inside `border` shorthands, so on those versions the section and row rules disappear.
   - Fix: add a plain fallback before each.
6. **Small clean-ups from this work.**
   - **Stale comments.** `Projects.css:24` and `:244` still mention Sort and "Show: Details". `separator.css` claims one shared rule, but the Experience ticker has its own copy. `showcaseContent.ts:1` still says "What I do".
   - **Leftover React code in Showcase:**
     - A `useCallback` that does nothing.
     - A reset in `useEffect` that could happen during render.
     - The `fonts.ready` measure can run after unmount.
   - **Cursor's `onUp` timeouts** are never cleared.
   - **The new code casts `as CSSProperties`** where the existing `VarStyle` helper fits.
   - **One section, four names:** Disciplines, Fields, Capabilities and `.sc-cap`. Settle on "Fields".

## 2. Loading: the biggest wins on the site as a whole

1. **The prerendered page stays hidden until the JS runs.**
   - Where: `scripts/prerender.mjs:55`, `main.tsx:16`.
   - Problem: `#root[data-prerendered]{visibility:hidden}` shows nothing until the 135 KB bundle has downloaded and run. The hero's intro gate then waits up to 1.2 s more (`INTRO_GATE_MAX`). If the JS fails, the page stays blank.
   - Fix: render the snapshot in its "before intro" state, keep it visible, and switch to `hydrateRoot`. This is the largest first-paint improvement available, likely 0.5–1 s+ on mid-range phones. It's a bigger job.
   - Quick partial fix: cut the gate to about 300 ms.
2. **A first visit to All work or a project page flashes "Loading…", then the footer jumps.**
   - Where: `App.tsx:121`.
   - Problem: the route's code only starts downloading after the main JS has run.
   - Fix:
     - Wait for `preloadForPathname(location.pathname)` before the first render.
     - Have the prerender add a `<link rel="modulepreload">` and the route's CSS for each route.
3. **Every project's full content ships with the home page.**
   - Fix: split `projects.ts` into a small index (cards, colours, fonts, dates) and lazy-load the page content with the project page. That saves about 10–15 KB gzip from first load.
4. **The footer morph code loads with the main bundle.**
   - Fix: load it in the same dynamic import as opentype. That saves about 5 KB gzip.

## 3. UI performance

1. **The featured card mask animates on the main thread.**
   - Where: `FeaturedCard.tsx:192`.
   - Problem: the polygon `clip-path` animation runs over the whole scroll range, with 96 keyframes, and `will-change: clip-path` stays on permanently. Every scroll frame repaints the card media, sometimes with video playing.
   - Fix: narrow the range to when the shape is changing, then drop `will-change`.
2. **Smaller per-frame costs (minor):**
   - Cursor checks what's under the pointer on every scroll frame, even when it's hidden.
   - DotGrid reads its own position on every pointer move, even off-screen.
   - The header runs two scroll handlers that each query the DOM.

   IntersectionObservers or cached positions would remove most of this.
3. **The All work gallery's `CoverVideo` sets `poster` directly.**
   - Problem: the poster downloads immediately, against the rule in `useLazyVideo`.

**Checked and fine:**

- **Hero portrait:** it's the largest image on first load. It's preloaded with matching `imagesrcset`, `fetchpriority="high"`, and width and height set.
- **Body font:** one file, preloaded, with `font-display: swap`.
- **Videos:** they don't download until near the screen and only play while on screen.
- **Collage thumbnails:** they're the right sizes.
- **Scroll listeners:** all passive.
- **Scroll-linked animations:** feature-detected, with end-state fallbacks.

## 4. Accessibility

1. **The hero sentence is likely silent to screen readers.**
   - Where: `Home.tsx:390`.
   - Problem: `aria-label` on a `<p>` isn't read, and the visible words are `aria-hidden`.
   - Fix: add a `sr-only` copy of the sentence inside the `<p>`.
2. **Muted text fails contrast in light mode.**
   - Measurements: `--text-muted` is 50% ink, which is 2.85:1 on the page colour and 3.04:1 on the wash. It needs 4.5:1. Dark mode passes.
   - Affected text: form labels, filter labels, the list Details text, the NotFound copy, and the skills ticker (about 3.2:1).
   - Fix: raise it to about 62% in light mode, or add a stronger token for small text.
3. **Home has no `<h1>`.**
   - Problem: after a page change, focus lands on "WORK", past the hero.
   - Fix: add a `sr-only` `<h1>Noah Hett</h1>` in the hero. Also align All work's hidden h1 ("All projects") with its title ("All work").
4. **Some focus states are too weak.**
   - Mobile menu links show no focus once the roll animation ends.
   - Contact fields only darken a 1px underline.
5. **Filter changes aren't announced.**
   - Fix: an `aria-live` line such as "Showing 3 projects". Radio semantics on ChoiceGroup is optional.
6. **The skills ticker can't be paused** by keyboard or touch.
7. **Collaborator initials are read instead of names** (`ProjectLayout.tsx:119`).
8. **The mobile hero uses `100vh`.**
   - Problem: on first load in iOS Safari, the hero's bottom sits under the toolbar.
   - Fix: `100svh`.

**Checked and fine:**

- **Cursor:** it's `aria-hidden`, keeps the native cursor, only runs for fine pointers, and respects reduced motion.
- **Reduced motion:** respected by the wipes, reveals, video and page transitions.
- **Hidden links:** links that are `aria-hidden` are also taken out of the tab order.
- **Empty alt text:** used only on decorative images or images inside named links.

## 5. Code structure (longer-term clean-up)

1. **Project data lives in a component folder.**
   - Problem: the discipline, field, focus and date helpers sit in `components/Showcase/showcaseContent.ts`, but three pages use them. Every project also has an unused `tags: []` field.
   - Fix: move them to `src/content/` or onto the `Project` type, and delete `tags`.
2. **Duplicated helpers.**
   - `titleStyle` exists 3½ times.
   - The `--pl`/`--pd` palette style is written inline 5 times.
   - The light/dark palette flip is in three CSS files and in Cursor.
   - Fix: one `projectStyle.ts`, plus one `.p-palette` rule in `tokens.css`.
3. **Slugs are plain strings.**
   - Problem: a typo in a lookup table compiles, and `bySlug` then throws during render and takes down the home page.
   - Fix: a `ProjectSlug` type with `satisfies` on the tables.
4. **Shared hooks are in the wrong places.**
   - `useInView` lives in `ExperienceDiagram/` but is used site-wide. Fix: move it to `utils/`.
   - `useMatch` duplicates `useIsMobile`. Fix: one `useMediaQuery`.
5. **Repeated values that should be tokens.**
   - Breakpoints are spread over 600, 800, 860, 900, 1024 and 1100, and 860 is also in JS.
   - The ease curve is repeated 34 times.
   - Fix: name both in tokens and constants.
6. **Repeated environment checks.** Raw `matchMedia('(prefers-reduced-motion…)')` appears in 7 places, although `utils/reducedMotion.ts` exists.
7. **Colour literals outside `tokens.css`:**
   - `#e5e5e5` and `#111111` (FeaturedCard);
   - `#a3a3a3` ×4 (SiteFooter);
   - a fallback in PageTransition.
8. **No formatter or linter is configured.**
   - Fix: add `.prettierrc` (single quotes, 120 width) and `eslint-plugin-react-hooks`, which would catch the dependency issues above.
9. **Two files named `Showcase.tsx`** (the project-page block and the home sections).
   - Fix: rename the home one, for example to `WorkSections`.
