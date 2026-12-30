# kitchen-manager

[![Project Status: WIP](https://www.repostatus.org/badges/latest/wip.svg)](https://www.repostatus.org/#wip)
[![CI](https://github.com/abdullahmorrison/kitchen-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/abdullahmorrison/kitchen-manager/actions/workflows/ci.yml)

A personal kitchen app: the dishes you can make, what's in the house, and a shopping list that keeps itself up to date. The plan is in [#1](https://github.com/abdullahmorrison/kitchen-manager/issues/1).

## Getting started

Requires [Node.js](https://nodejs.org) 22 or later.

```sh
git clone https://github.com/abdullahmorrison/kitchen-manager.git
cd kitchen-manager
npm install
npm run dev
```

Then open http://localhost:3000. Settings are environment variables, listed in [.env.example](.env.example). To try it with dishes and a stocked pantry, start it with `SAMPLE_KITCHEN=1`.

## Hosting

`docker compose up -d --build` serves the app on this machine only, at http://localhost:3060. There is no sign-in, so don't put it on the public internet: reach it from a phone over a private network. Phones install it only from an HTTPS address, which [Tailscale Serve](https://tailscale.com/kb/1312/serve) provides.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
