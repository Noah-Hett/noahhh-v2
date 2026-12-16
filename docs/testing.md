# Testing

Two runners, kept deliberately small.

| Command | Runner | What it covers |
|---|---|---|
| `npm test` | Vitest + Testing Library, jsdom | Pure logic and single components (`src/**/*.test.ts(x)`). |
| `npm run test:e2e` | Playwright, Chromium + WebKit | The built, prerendered site in a real browser (`e2e/*.spec.ts`). |

## Unit tests

- Live next to the code they test, as `*.test.ts` / `*.test.tsx`.
- `vitest.config.ts` reuses `vite.config.ts`, so imports resolve as in the app. CSS imports are stubbed.
- `npm run test:watch` re-runs on save.

## End-to-end tests

- `npm run test:e2e` runs `npm run build` (typecheck, Vite build, prerender), then Playwright.
- Playwright starts `vite preview` on port 4173, which serves each route's prerendered file
  (`dist/projects.html` at `/projects`, as Cloudflare Pages does). It reuses a preview already running there.
- To re-run against an existing build: `npx playwright test` (add `--project=chromium` or a file name to narrow).
- First run on a new machine: `npx playwright install chromium webkit`.
- Failures keep a trace in `test-results/`; open it with `npx playwright show-trace <path>`.

These tests guard behaviour that only exists in the build: the prerendered snapshot before JS runs, route
preloads on a cold load, hydration, layout shift, focus styles and contrast (axe-core).

## Lint and format

- `npm run lint`: ESLint with only the React hook rules (`rules-of-hooks` errors, `exhaustive-deps` warns).
  Types and unused code are `tsc -b`'s job (part of `npm run build`).
- `npm run format` / `npm run format:check`: Prettier, single quotes, 120 wide (`.prettierrc`). The existing
  code hasn't been reformatted yet, so `format:check` currently reports most files; format files as you touch
  them, or in one dedicated commit.
