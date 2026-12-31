# End-to-end tests

Cypress drives the built app against the real API in mock mode (`USE_MOCKS=true`), so tests need no
API keys and call no outside services. Each test signs up its own user (`cy.signUp()`), so tests share no
data and the database never needs a reset.

In CI, `.github/workflows/e2e.yml` runs them on pull requests, on pushes to `main` and nightly, against the
latest API image (the API repo's `main`). To test against another API version, start the workflow by hand
and give its image tag. Locally:

1. Start Postgres and Redis (the API repo's `docker-compose.yml`).
2. Start the API on port 8000 in mock mode, with its own database, so test users stay out of your
   development data. Run it with the settings below, and without the demo limits
   (`MAX_WORDS_PER_USER`, `SEARCHES_PER_LANGUAGE`, `ACCOUNT_TTL_HOURS`). Environment variables override
   the API's `.env` but can't unset what it sets, so start uvicorn from another folder
   (`uvicorn --app-dir <api repo> main:app --port 8000`) if your `.env` has them. Create the database once,
   then run `alembic upgrade head` and `python -m games.seed` against it.

   ```sh
   DATABASE_URL=postgresql+psycopg://app_user:dev_password@localhost:5432/language_app_e2e
   REDIS_URL=redis://localhost:6379/2
   USE_MOCKS=true
   ROOT_PATH=/api
   SIGNUP_LIMIT=1000
   AUDIO_ENGINES='["google"]'
   IMAGE_SEARCH_PROVIDERS='["pixabay"]'
   EXAMPLE_GENERATORS='["cloudflare"]'
   TEXTS_ENABLED=true
   EXAMPLE_TRANSLATION=true
   ```

3. Build and serve the client: `npm run build && npm run preview`. It serves on port 4173 and proxies
   `/api` to port 8000.
4. Run `npm run e2e` (headless), or `npm run e2e:open` to watch and debug the tests in the Cypress app.

Find elements by role and label (`cy.findByRole`, `cy.findByLabelText`, from Testing Library) rather than
by CSS class.

## Korean typing

Korean is typed with an input method. A syllable is composed from several key presses, and an Enter
while one is still open only finishes it. `cy.type` can't reproduce this, so `support/ime.ts` drives
Chrome's own input-method handling through the DevTools protocol:

- `cy.imeType("가", "게")`: `가` is typed and finished, and `게` is still being composed
- `cy.imeCommit("게")`: finishes the syllable being composed
- `cy.pressEnter()`: a real Enter, which submits a form unless the app stops it

This works in Chrome and Electron only, so `npm run e2e` uses Chrome. Each test of this kind was checked
by removing the app's guard (from `src/shared/lib/ime.ts`): the test then fails.

## Accessibility

`e2e/a11y.cy.ts` runs axe (`axe-core`) on every main screen, in the light and the dark theme. The app
targets WCAG 2.2 Level AA, so axe runs only its rules tagged for WCAG A and AA (`wcag2a`, `wcag2aa`,
`wcag21a`, `wcag21aa`, `wcag22aa`). Automated rules cover only part of WCAG; passing them doesn't mean the
app meets it.

- `cy.checkA11y("screen name")` checks the whole page as rendered. Serious and critical violations fail the
  test; every violation, with the elements and axe's reason (for contrast, the measured ratio), is printed
  in the terminal as `[a11y] <screen> | <impact> | <rule> | <count> | <help>`, and in the Cypress log.
- `cy.emulateColorScheme("dark")` sets the system theme the app follows (a new user has no saved theme).
  Chrome only, like the Korean typing commands.
- Check a modal or a toast only once it has faded in (`opacity` 1): halfway, axe measures the contrast of
  see-through text.
- A new page or modal gets a check here.
