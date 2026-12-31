# CLAUDE.md

Frontend of Language Power, a vocabulary trainer: React 19, TypeScript (strict), Vite, React Router 7, TanStack Query 5, Mantine 9, Zod. The backend is a separate repository ([language-power-api](https://github.com/marusyaganza/language-power-api)). The README's "Data flow" and "Project structure" sections explain the design. This file holds the rules to follow when changing or reviewing code.

## Commands

```bash
npm run dev        # dev server; proxies /api to the backend on http://localhost:8000
npm run typecheck  # tsc for src and cypress
npm run lint
npm test           # Vitest, pure logic only
npm run build
npm run e2e        # Cypress against `npm run preview` and the API in mock mode (cypress/README.md)
```

A change is done when typecheck, lint, test and build pass. That is what CI runs.

## Layers

Code is organised by feature (`src/features/<landing|auth|words|games|texts>/`) over a thin shared layer. Dependencies point one way: `app → features → shared / api / theme / context`. Features use each other only through their `index.ts`.

- **`schemas.ts`:** Zod schemas for the feature's API responses; types come from `z.infer`.
- **`api.ts`:** endpoint functions. The only place that calls `apiFetch`.
- **`queries.ts`:** the query key factory and a named hook for every query and mutation.
- **`lib/`:** pure logic (reducers, transforms), unit-tested.
- **`components/`, `pages/`:** UI. Pages are thin.

Code moves to `src/shared/` only once two features need it.

## Rules

- **The API contract is written by hand.** No codegen and no shared types with the backend. `apiFetch` parses every response with the schema it is given (`schema: null` only for a 204). No Zod transforms: keep the backend's snake_case. Request bodies are plain TS types, not validated. The live spec is at `http://localhost:8000/openapi.json` when the backend runs.
- **React Query is the only store for server data.** Components never call `fetch`, `useQuery` or `useMutation` directly. Every key comes from the feature's key factory and includes every input that changes the response (language, page, filters). Mutation hooks own cache updates and toasts; components own navigation, through `mutate(vars, { onSuccess })`.
- **`currentUser` is the single source of auth.** A 401 or 403 invalidates it, and `/auth/me` decides. Login and signup set it; logout removes it.
- **The router only navigates** (no loaders). Route paths come from `src/shared/paths.ts`, never hand-written strings. Shareable view state (search, page, sort, game mode) lives in the URL.
- **Context is for the study language only.** Per-user settings go through `src/shared/lib/userPrefs.ts` (`localStorage`, keyed by user id, read through Zod).
- **Requests that cost something run once.** Dictionary search spends a demo search, and starting a game creates a backend session: no refetch, no retry for those. Keep that when touching them.
- **Environment variables are read only in `src/config.ts`.**
- **Forms use `@mantine/form`.** Create and edit share one form and a pure function that builds the request. Korean is typed with an input method: Enter that finishes a syllable must not submit (`src/shared/lib/ime.ts`).
- **Styling uses theme tokens only** (`var(--app-*)` or Mantine color names), no hex in components. Style props for spacing, CSS modules for visuals. New button looks go through a theme variant (`variant="sage"`) or `mod={{ 'hover-fill': ... }}`. Itim for content, Jost for UI; never bold Itim. Check both themes: dark is the default.
- **Highlights are never gray.** Selected and active states use a solid sage fill (as `variant="sage"`), not a translucent tint, which turns gray on navy. Green and red are kept for grading.
- **Accessibility: the app targets WCAG 2.2 Level AA.** Say it *targets* AA, never that it *meets* it: automated checks cover only part of it. Contrast at least 4.5:1 for text and 3:1 for large text and UI parts, in both themes.
- **Every control has a name.** An icon-only control gets an `aria-label`. Mantine renders some controls with an icon and no name, so set their labels: `getControlProps` on `Pagination`, `aria-label` on `ActionIcon`. The theme already names Modal, Drawer and Notification close buttons and underlines links in text (`src/theme/theme.ts`): keep those defaults. Lint (`jsx-a11y-x`) checks raw JSX only and can't see what a Mantine component renders.
- **Every new page, modal or toast gets an axe check** in `cypress/e2e/a11y.cy.ts` (`cy.checkA11y`), in both themes. Serious and critical violations fail the test (`cypress/README.md`).
- **Components:** named exports, one per file, PascalCase, CSS module next to the component. No `any`. Imports use `@/` across folders and relative paths within a feature.
- **Tests:** Vitest for pure logic; Cypress for flows. Test what is likely to break; don't chase coverage.
- **Diagrams:** the README's Mermaid diagrams (architecture, deployment) are the same in both repos (this one and [language-power-api](https://github.com/marusyaganza/language-power-api)). A change that adds or removes a service, or changes which deployment uses it, updates them in both.
- **Scope:** a change touches only what its task needs. Mention unrelated problems instead of fixing them.

## Reviewing

Check in this order:

1. A request that spends something (demo search, game session, audio generation) able to run twice: refetch, retry, StrictMode, double submit.
2. The contract: a response not parsed by a schema, or a schema that no longer matches the backend.
3. Cache correctness: a query key missing an input, or a mutation that leaves stale data.
4. Accessibility, against WCAG 2.2 AA: a control without a name (read what a Mantine component renders, not only the JSX), keyboard use and focus, contrast in both themes, a new screen without an axe check.
5. Everything else: bugs, missing tests for logic likely to break, unclear names.

Skip formatting and style that ESLint and TypeScript already enforce.
