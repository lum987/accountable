This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new. Alembic migrations update the tables when they change, so later features don't wipe real data, and they run by themselves when the backend starts.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` fetches whatever is missing on the first run, then starts the backend and the frontend together and prints the app's address
- `npm test` runs all the tests and fails if any test fails
- `npm run check` runs every check below, then `npm test` with a coverage floor, and fails if any of them fails
- `npm run check:quick` runs the same checks without the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the database to the sample data, after asking
- `npm run empty` empties the database, after asking

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.

The checks behind `npm run check`:

1. Frontend: Prettier for formatting, ESLint (the recommended TypeScript, React Hooks and accessibility rules) for lint, and `tsc` for types
2. Backend: `ruff format` for formatting, `ruff check` for lint, and `ty` for types
3. A cyclomatic complexity of at most 15 per function, from ESLint's `complexity` rule and ruff's C901 rule
4. `gitleaks`, over the repo's files and its history. The git-ignored `.env` is allowed to hold secrets. gitleaks is the one tool installed outside npm and uv (`brew install gitleaks` on a Mac).
5. Unit test coverage of at least 80%, on the backend (`pytest-cov`) and on the frontend (Vitest with `@vitest/coverage-v8`), measured on lines, statements, functions and branches

The frontend stays on TypeScript 6, because `typescript-eslint` doesn't support TypeScript 7 yet. Move up when it does.
