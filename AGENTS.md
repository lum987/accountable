# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: what Accountable does and how it's built today. Read this first.
- `docs/changes/<branch name>/`: the current change, with its `intent.md` (what we're changing and why) and `plan.md` (how). Read only the folder for the branch you're on, and ignore the other folders in `docs/changes/`.
- `docs/STANDARDS.md`: the coding standards. Follow them in all code you write.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/IMPROVE.md`: the improve-the-harness step, run at Deploy

Update `docs/STATUS.md` when you finish a piece of work

## Checks and testing

Run `npm run check` from the project root before calling any work finished, and fix what it finds until it passes. It fails if any of these fail:

- Prettier and ESLint for the frontend, with a cyclomatic complexity of at most 15 per function
- `ruff format` and `ruff check` for the backend, with the same complexity limit (C901)
- `tsc` for the frontend and `ty` for the backend
- `gitleaks` over the repo's files and history, allowing the git-ignored `.env`
- `npm test`, with unit test coverage of at least 80% on the backend and on the frontend

`npm run check:quick` runs the same checks without the end-to-end tests, for use while working. `npm run format` fixes the formatting. Don't weaken a rule to make a check pass: if one doesn't suit the project, ask first.

`npm test` is the tests alone, and `npm run check` runs it too. It runs the type check, the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright), ends with a summary, and exits with an error if any of them failed. It takes about two minutes on 10 cores, and uses its own temporary databases. It picks the number of end-to-end workers from the machine's cores and memory. `ACCOUNTABLE_TEST_WORKERS=2 npm test` sets it by hand.

Pytest and Playwright refuse to start on their own, because `npm test` is what sets up those databases.

## Deploy

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.
