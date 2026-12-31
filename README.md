# Language Power Frontend

[![CI](https://github.com/marusyaganza/language-power-client/actions/workflows/ci.yml/badge.svg)](https://github.com/marusyaganza/language-power-client/actions/workflows/ci.yml)

Language Power is a spaced-repetition language-learning app: a React + TypeScript client (this repo) with a FastAPI (Python) backend.

Look up words, save them to a personal vocabulary, and practise them in short games timed by a custom spaced-repetition scheduler. This repository is the client for Language Power v3, built with Vite. The backend ([language-power-api](https://github.com/marusyaganza/language-power-api)) owns data, accounts, dictionary lookups and game scheduling. Everything except the landing, login and sign-up pages requires a signed-in user.

**Live demo: [language-power.netlify.app](https://language-power.netlify.app/)**. Sign up with any email address; demo accounts are deleted after 24 hours. See [Demo](#demo) for the limits.

![Search results for "lever": two dictionary entries (noun and verb) with pronunciation, audio, definitions, an example, an illustration, word forms and a save button.](docs/screenshot-search.png)

![The Noun Gender game after a wrong answer: "el" is marked wrong, "la" is outlined as correct for "manzana", with a Continue button.](docs/screenshot-game.png)

## Status

- Active development
- Deployed twice from the same build: a public demo and a private instance. Frontend on Netlify, API on Google Cloud Run
- Built and tested against the v3 FastAPI backend
- In beta on both: Korean as a study language, and AI example sentences
- On the private deployment only: generating a word's pronunciation audio and searching for a word's image (both beta), texts to read, and AI translation of examples

## Features

- Sign up, log in and log out with a server-side session (cookie-based). The backend can turn sign-up off
- Switch the study language: Spanish, English, or Korean (beta). The selector offers only the languages the server enables (`GET /auth/config`)
- Search the dictionary, with spelling suggestions when a word isn't found
- Save words from search results or add your own, then edit definitions, examples, pronunciation audio, image, etymology and your own notes
- Write an example sentence for one definition with AI (beta), then check and edit it before saving. The form shows how many are left where the server limits them
- Translate a Spanish or Korean example into English with AI (private deployment only): the button appears while the translation field is empty
- Generate pronunciation audio for a word that has none (beta): pick a voice, listen, and keep it by saving the word. A dictionary's own recording is never replaced
- Find an image for a saved word (beta): search Pixabay starting from the word's English meaning, filter photos or illustrations, pick one, and keep it by saving the word
- Browse the vocabulary with search, sorting and pagination kept in the URL
- Save texts to read and learn words from (private deployment only): paste subtitles (timestamps can be cleaned out), lyrics or a dialogue, click a word to look it up and save it with its sentence, or select a phrase to save it with a form filled by AI. Saved words are marked in the text. The pages appear only where the server has texts on (`GET /auth/config`)
- Practise saved words in six games: Pick the Meaning, Pick the Word, Type the Word, Listen & Type, Name the Picture and Noun Gender (Spanish only)
- Two game modes: spaced repetition (only words that are due) and review (any saved word)
- Adjust the spaced repetition settings: learning steps, review intervals, strict mode, with presets
- Pronunciation audio in games, with a mute option
- Light and dark theme. Theme, study language and sound are remembered per user on the device

English and Spanish search results come from the [Merriam-Webster Dictionary API](https://dictionaryapi.com/) and credit it with the Merriam-Webster logo, as the API's terms require. Korean ones come from the [Korean Learners' Dictionary](https://krdict.korean.go.kr) of the National Institute of Korean Language (CC BY-SA 2.0 KR), imported into the backend's database; search results and the Korean vocabulary credit it, as the license requires. Korean text is typed with an input method, so forms don't submit on the Enter that finishes a syllable. For local development and tests, the backend has a mock mode with a few made-up entries per language; the search page lists them, and shows a "Mock dictionary" label instead of the credit.

## Demo

The public demo is at [language-power.netlify.app](https://language-power.netlify.app/). It runs the same build as the private deployment. The backend's settings make it a demo, and `/auth/config` tells the client about them:

- Sign-up is open, and any email address works. Nothing is ever sent to it
- Search uses the live Merriam-Webster API, limited to 10 searches per language per account. The search page shows how many are left
- AI example sentences (beta) are limited to 10 per language per account, and a daily cap for everyone together
- Accounts and their data are deleted after 24 hours, and each can save up to 100 words
- New users see a short "search, save, play" guide on the games page
- English, Spanish and Korean (beta). Audio generation, image search, texts and AI translation of examples stay on the private deployment

The limits exist because Merriam-Webster's free plan allows 1,000 queries a day per dictionary. The backend also caps the whole demo at 800 searches per language and 50 new accounts a day; when the day's accounts are taken, the sign-up page says when it opens again, in the visitor's own time.

## Tech stack

- React 19
- TypeScript (strict)
- Vite
- React Router 7 (data router, lazy-loaded routes)
- TanStack React Query 5
- Mantine 9 (core, form, modals, notifications)
- Zod
- Vitest, and Cypress with axe for end-to-end and accessibility checks
- ESLint (typescript-eslint, React Hooks and JSX accessibility rules)
- Sentry for error reporting on the demo
- Volta with Node `24.19.0`

## System architecture

```mermaid
flowchart LR
  accTitle: Architecture
  accDescr: A React client calls the FastAPI app over HTTPS with a session cookie. The app keeps auth and game sessions in Redis, and users, words, learning progress and the Korean dictionary in PostgreSQL. It looks words up in the Merriam-Webster API and writes example sentences with Cloudflare Workers AI. On the private deployment only, it also uses Google Cloud Text-to-Speech, Pixabay and Cloud Storage.

  client["<b>React client</b><br/>TanStack Query"]
  api["<b>FastAPI</b><br/>routers → services<br/>→ repositories<br/>SQLAlchemy 2.0, Alembic<br/>custom spaced-repetition<br/>scheduler"]
  redis["<b>Redis</b><br/>auth and game sessions"]
  postgres["<b>PostgreSQL</b><br/>users, words, progress<br/>Korean dictionary (beta)"]
  mw["<b>Merriam-Webster API</b><br/>English and Spanish"]
  cloudflare["<b>Cloudflare Workers AI</b><br/>example sentences (beta)"]
  private["<b>Private deployment only</b><br/>Google Text-to-Speech: audio<br/>Pixabay: image search<br/>Cloud Storage: saved files<br/>(audio and images in beta)"]

  client -->|"HTTPS / JSON,<br/>session cookie"| api
  api --> redis
  api --> postgres
  api --> mw
  api --> cloudflare
  api -.-> private

  classDef client fill:#d0bfff,stroke:#1e1e1e,color:#1e1e1e
  classDef api fill:#b2f2bb,stroke:#1e1e1e,color:#1e1e1e
  classDef redis fill:#ffc9c9,stroke:#1e1e1e,color:#1e1e1e
  classDef postgres fill:#a5d8ff,stroke:#1e1e1e,color:#1e1e1e
  classDef outside fill:#ffec99,stroke:#1e1e1e,color:#1e1e1e
  classDef oneOnly fill:#ffec99,stroke:#1e1e1e,color:#1e1e1e,stroke-dasharray:6 4
  class client client
  class api api
  class redis redis
  class postgres postgres
  class mw,cloudflare outside
  class private oneOnly
```

Dashed boxes and arrows exist on one deployment only.

The client is the box on the left: it renders the UI and keeps server data in TanStack Query. Everything else (accounts, the dictionary, vocabulary, scheduling and grading) belongs to the [backend](https://github.com/marusyaganza/language-power-api).

## Data flow

- **React Router** handles navigation. Routes are lazy-loaded, and everything behind the auth guard requires a session.
- **React Query is the only store for server data.** Components never call `fetch`. Every query and mutation is a named hook with keys from a per-feature key factory. Mutation hooks own cache updates and toasts, pages own navigation. 4xx responses are not retried.
- **Zod checks the API contract at runtime.** Frontend and backend live in separate repositories with no shared types or code generation, so `apiFetch` parses every response with the feature's schema. A mismatch fails loudly with the request and the field (`Unexpected response from GET /games: … at [0].due_word_count`) instead of turning into `undefined` deep in a component. Request bodies are plain TypeScript types, and the backend validates them.
- **Mantine** provides the UI components, forms, modals and notifications. All colors are tokens defined in `src/theme/theme.ts`.
- **Shareable view state lives in the URL**: vocabulary search, page and sort, and game mode survive reloads and can be linked.
- **Per-user preferences** (theme, study language, sound) are kept in `localStorage`, keyed by user id.

Dictionary search results are kept for the whole visit and never refetched, because on the demo every search request uses up one of the account's searches. For the same reason the search is a `POST`: browsers don't send the session cookie with a cross-site `POST`, so another site can't spend them. Saving or deleting a word updates the `saved` flag in the cached results instead. A failed search isn't retried on its own either: a response lost on the way still uses up a search, so the page offers a "Try again" button, only when trying again can help (a network error or a server error, not a search limit).

Starting a game creates a session on the backend (`POST`), so its query runs once per visit: no background refetch, no retry, not abortable. It is dropped when the page unmounts. Asking for the result ends the session and is safe to repeat. Sending an answer is too: the backend grades each question once and answers a repeat with the first grade, so after a network or server error the answer is sent again up to twice. If the backend has dropped the session (20 minutes without an answer), the game stops and explains which answers were saved before sending the player back to the games list. A copy in `sessionStorage` lets a reload resume the game, and opening the games list clears it, so clicking a game card always starts a new session.

Generating audio stores nothing by itself. `POST /audio/generate` returns the recording as a `data:` URL to play in the form, plus a token. Saving the word sends the token, and only then does the backend store the file and set the word's `audio_url`. Closing the form without saving leaves nothing behind: the server drops unused generations after 24 hours.

Picking an image stores nothing either. The picker shows Pixabay's own thumbnails, and the form keeps only the picked image's source and id. Saving the word sends that pick, and the backend downloads the image, stores a 512 px copy and sets `img_url`. The picker has no `<form>` of its own: it is a modal rendered in a portal, but React bubbles its events through the word form around it, so Enter in its search box searches instead of submitting.

## Project structure

Code is organised by feature over a thin shared layer.

| Path             | Responsibility                                                                     |
| ---------------- | ---------------------------------------------------------------------------------- |
| `src/app`        | Entry point, providers, router, layouts, auth guard, error and 404 screens, error reporting |
| `src/api`        | `apiFetch` (fetch + Zod validation) and `ApiError`                                 |
| `src/config.ts`  | The only module that reads environment variables                                   |
| `src/context`    | Study language (the only React context)                                            |
| `src/features`   | Feature modules: `landing` (public home page), `auth`, `words` (search and vocabulary), `games`, `texts` (texts to read, private deployments only) |
| `src/shared`     | Components, hooks and helpers used by more than one feature, route paths          |
| `src/theme`      | Mantine theme, design tokens, global styles                                        |

Each feature has the same layout:

```
features/games/
  schemas.ts     Zod schemas for this feature's API responses (types are inferred)
  api.ts         endpoint functions
  queries.ts     query keys and React Query hooks
  lib/           pure logic, unit-tested
  components/
  pages/
  index.ts       public surface for other features
```

Dependencies point one way: `app → features → shared / api / theme / context`. Features use each other only through `index.ts`.

## Requirements

- [Volta](https://volta.sh/)
- Node.js `24.19.0`
- npm
- A running instance of the [v3 backend](https://github.com/marusyaganza/language-power-api)

The Node version is pinned in the `volta` field of `package.json`, so Volta selects it automatically inside the project directory.

## Local development

1. Install [Volta](https://volta.sh/).
2. Install dependencies from the lockfile:

   ```bash
   npm ci
   ```

3. Start the [backend](https://github.com/marusyaganza/language-power-api) locally. The frontend expects it on `http://localhost:8000`.
4. Start the frontend:

   ```bash
   npm run dev
   ```

   The dev server runs on `http://localhost:5173`.

To check a production build locally, run `npm run build` and then `npm run preview`.

## Configuration

The client calls the API on its own origin under `/api`, and a proxy forwards those requests to the backend without the prefix (`/api/auth/me` → `/auth/me`):

| Environment | Proxy                                                | Backend                 |
| ----------- | ---------------------------------------------------- | ----------------------- |
| Development | Vite dev server (`server.proxy` in `vite.config.js`) | `http://localhost:8000` |
| Production  | Netlify rewrite rule in `netlify.toml`               | Google Cloud Run, from the site's `API_ORIGIN` variable |

```mermaid
flowchart TB
  accTitle: Deployment
  accDescr: The browser loads the React build from Netlify, which signs and proxies /api/* to the API container on Google Cloud Run. The API uses Neon for PostgreSQL, Upstash for Redis, the Merriam-Webster API and Cloudflare Workers AI. The private deployment adds Google Cloud Text-to-Speech, Cloud Storage and Pixabay, and the demo adds Sentry. GitHub Actions tests, builds and deploys the image.

  browser["<b>Browser</b>"]
  netlify["<b>Netlify</b><br/>React build (static files)<br/>signs and proxies /api/*"]
  actions["<b>GitHub Actions</b><br/>tests → build → deploy<br/>started by hand"]
  run["<b>Google Cloud Run</b><br/>API container<br/>max 1 instance<br/>on start: migrations →<br/>seed games → uvicorn"]
  upstash["<b>Upstash</b><br/>Redis, TLS"]
  neon["<b>Neon</b><br/>PostgreSQL"]
  apis["<b>Outside APIs</b><br/>Merriam-Webster<br/>Cloudflare Workers AI"]
  extra["<b>Private features</b><br/>Google Text-to-Speech<br/>Cloud Storage<br/>Pixabay"]
  sentry["<b>Sentry</b><br/>error reports"]

  browser --> netlify
  netlify -->|"/api/* (same origin)"| run
  actions -->|"Workload Identity<br/>Federation"| run
  run --> upstash
  run --> neon
  run --> apis
  run -.->|"private only"| extra
  run -.->|"demo only"| sentry
  netlify -.->|"/sentry, demo only"| sentry

  classDef client fill:#d0bfff,stroke:#1e1e1e,color:#1e1e1e
  classDef api fill:#b2f2bb,stroke:#1e1e1e,color:#1e1e1e
  classDef redis fill:#ffc9c9,stroke:#1e1e1e,color:#1e1e1e
  classDef postgres fill:#a5d8ff,stroke:#1e1e1e,color:#1e1e1e
  classDef outside fill:#ffec99,stroke:#1e1e1e,color:#1e1e1e
  classDef browser fill:#99e9f2,stroke:#1e1e1e,color:#1e1e1e
  classDef oneOnly fill:#ffec99,stroke:#1e1e1e,color:#1e1e1e,stroke-dasharray:6 4
  classDef ci fill:#e9ecef,stroke:#1e1e1e,color:#1e1e1e
  class browser browser
  class netlify client
  class actions ci
  class run api
  class upstash redis
  class neon postgres
  class apis outside
  class extra,sentry oneOnly
```

Dashed boxes and arrows exist on one deployment only. The public demo and the private deployment run the same code, each with its own Google Cloud project, database, Redis and secrets.

In production the rewrite is also signed: Netlify adds an `X-Nf-Sign` header to every request it forwards, and the API rejects requests without a valid one, so it can only be reached through the site.

Both Netlify sites (private and demo) build from this repo. `netlify.toml` can't read environment variables, so the build command writes each site's `API_ORIGIN` into the rewrite rule, and fails if it isn't set. `netlify.toml` also sets security headers: a Content-Security-Policy that allows only the site's own scripts and requests (plus Google Fonts, images and audio from any `https:` host, since users can add their own links, and audio from `data:` URLs for generated-audio previews), `X-Content-Type-Options`, `Referrer-Policy` and `Cross-Origin-Opener-Policy`.

There are no feature flags in the client. Runtime settings that belong to the backend are fetched from it: `/auth/config` says whether sign-up is enabled and open today, whether the dictionary is mocked, which study languages and audio engines are on, whether image search, AI examples, AI translation, texts and their AI help are on, and the demo's limits (searches and AI examples per language, account lifetime), which are `null` on the private deployment.

### Netlify site variables

Set in each site's settings on Netlify. The build fails without `API_ORIGIN`; without `API_SIGNATURE_TOKEN` the site builds, but the API rejects every request.

| Variable | Sites | Secret | Notes |
| -------- | ----- | ------ | ----- |
| `API_ORIGIN` | both | no | The API's Cloud Run URL, without a trailing slash. Written into the `/api/*` rewrite at build time |
| `API_SIGNATURE_TOKEN` | both | yes | Signs every proxied request (`X-Nf-Sign`). The same value as the API's `PROXY_SIGNATURE_SECRET` on that deployment |
| `VITE_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | demo | `SENTRY_AUTH_TOKEN` only | Error reporting; see [Error reporting](#error-reporting) |

`NODE_VERSION` and `VITE_SENTRY_ENVIRONMENT` are set in `netlify.toml`.

### Auth and cookies

Authentication uses a server-side session. The backend sets an `HttpOnly`, `SameSite=Lax` session cookie on login. The client never reads or stores a token.

Because of the proxy, the browser only ever talks to the site's own origin. The cookie is first-party, there are no CORS preflights, and the API's address never reaches the browser. Calling the API directly from another site would not work: a `Lax` cookie isn't sent on cross-site requests.

Any 401 or 403 response makes the app re-check `/auth/me`. If the session is gone, the auth guard redirects to the login page.

## Error reporting

Crashes and unexpected errors on the public demo are reported to [Sentry](https://sentry.io). The private deployment has no DSN, so reporting is off there. It runs in error-only mode: no performance tracing and no session replay, so the only cost is the SDK in the main bundle (about 30 kB gzipped), and a request goes out only when an error is sent.

What gets reported:

- Uncaught errors and unhandled promise rejections
- Errors caught by the route error screen, including page chunks that fail to load
- React errors outside the router
- Failed requests that point to a bug: responses that don't match the Zod schema, 5xx answers, and exceptions thrown by client code. Expected answers (4xx), the dictionary outage (503) and network errors are not reported

Reports carry the user's id, never the email. They are sent through a same-origin `/sentry` route that Netlify forwards to Sentry, so ad blockers don't drop them. The build writes that rule to `dist/_redirects` from the DSN, so the DSN isn't kept in the repo. It isn't secret either: the browser needs it, so it is part of the bundle.

| Variable                  | Where             | Notes                                                                        |
| ------------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `VITE_SENTRY_DSN`         | Netlify (demo)    | Turns reporting on. Without it (private site, local dev, tests) the SDK isn't started |
| `VITE_SENTRY_ENVIRONMENT` | `netlify.toml`    | Set per deploy context: `production`, `deploy-preview`, `branch-deploy`      |
| `SENTRY_AUTH_TOKEN`       | Netlify (secret)  | Build only. Uploads source maps, then deletes them from `dist`               |
| `SENTRY_ORG`, `SENTRY_PROJECT` | Netlify      | Build only. Where the source maps go                                         |

Without `SENTRY_AUTH_TOKEN` the build makes no source maps at all, so they are never published.

## Scripts

| Script              | Description                                       |
| ------------------- | ------------------------------------------------- |
| `npm run dev`       | Start the Vite dev server                         |
| `npm run build`     | Production build into `dist/`                     |
| `npm run preview`   | Serve the production build locally                |
| `npm run lint`      | Run ESLint                                        |
| `npm run typecheck` | Run TypeScript checks (`tsc`, strict settings)    |
| `npm test`          | Run Vitest unit tests                             |
| `npm run e2e`       | Run Cypress end-to-end tests (headless)           |
| `npm run e2e:open`  | Open Cypress to run and debug end-to-end tests    |

Unit tests cover pure logic: form-to-request transforms, URL state, game progress and availability rules, settings forms, search limits, when audio can be generated, what the form sends for a picked image, which languages are offered, Korean input-method handling, error parsing and the API client. They don't need a running backend. End-to-end tests (Cypress) run the built app against the real API in mock mode; [cypress/README.md](cypress/README.md) explains how to run them.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, tests and build on every push to `main` and on pull requests. The end-to-end tests (`.github/workflows/e2e.yml`) run at the same times, and nightly, against the latest published Docker image of the API.

## Related backend

Backend repository: [language-power-api](https://github.com/marusyaganza/language-power-api) (FastAPI, PostgreSQL, Redis).

Almost every flow depends on this API: accounts, dictionary search, vocabulary and games. Without it the frontend loads, but only shows the public pages and request errors.

## Limitations

- Requires a running backend. There is no mock API on the client side
- Most features require a signed-in user
- The demo limits dictionary searches (10 per language per account) to stay within Merriam-Webster's free plan
- Korean and AI example sentences are in beta. Audio generation and image search are in beta and not on the demo, and neither are texts and AI translation of examples
- Unit tests cover pure logic only; components are tested end to end, with Cypress against the API in mock mode
- UI and API may still change during active development

## License

[MIT](LICENSE)
