# Contributing

Bug reports, ideas, and code are welcome.

## Reporting bugs and suggesting features

Search the [existing issues](https://github.com/abdullahmorrison/kitchen-manager/issues) first, then open one with the matching form. Describe the problem, not just the solution.

## Making changes

Work on a branch and open a pull request. Keep it focused on one thing and name the issue it closes. Before committing, run the checks:

    npm run lint
    npm run typecheck
    npm test

For changes to how pages behave, also run the end-to-end tests. They build the app and drive it in a real browser, on a throwaway database:

    npx playwright install chromium   # once
    npm run test:e2e

CI runs all of these, plus a Docker build, on every pull request.

## How the code is laid out

- `app/`: pages and server actions, one folder per tab
- `components/`: pieces shared between pages
- `db/`: the tables. After changing `schema.ts`, run `npm run db:generate` and commit the migration it writes
- `lib/`: the rules of the kitchen, as plain functions with a `.test.ts` next to each
- `e2e/`: browser tests

## Commit messages

Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org), because the title becomes the commit on `main`:

    <type>(<optional scope>): <summary>

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Add `!` after the type for a breaking change. For example, `feat(pantry): warn when something is about to expire`.
