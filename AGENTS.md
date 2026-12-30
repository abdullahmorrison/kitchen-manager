# Agent instructions

Read [CONTRIBUTING.md](CONTRIBUTING.md) and follow it.

Personal, uncommitted instructions can go in `AGENTS.local.md` (ignored by git).

## Design in Figma first

Don't build UI that isn't designed in [Figma](https://www.figma.com/design/AwZkEar6qyxxtTZ1Zitm8F). If a feature changes what's on screen and the design doesn't exist yet, design it there first and build only once it's approved. A button in the design appears in the app only once it does something.

## This repository is public

Personal settings (names, addresses, stores) and secrets come from environment variables, never code, tests or issues. Document each variable in `.env.example`.

## Pull requests

One small pull request per change, each tied to an issue, with tests alongside the code. Review the diff yourself and merge once CI is green.

## This is NOT the Next.js you know

This version has breaking changes. Read the relevant guide in `node_modules/next/dist/docs/` before writing code, and heed deprecation notices.
