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

`docker compose up -d --build` serves the app on this machine only, at http://localhost:3060. The app has no sign-in, so don't put it on the public internet: reach it from a phone over a private network. Phones install it only from an HTTPS address, which [Tailscale Serve](https://tailscale.com/kb/1312/serve) provides.

## Scanning groceries

The Pantry’s add screen can scan barcodes and QR codes with the phone’s camera, which only works on an HTTPS address. A code it hasn’t seen is looked up in [Open Food Facts](https://world.openfoodfacts.org), a free, open database. Only the number is sent. What you call it is remembered, so the next scan needs no looking up.

## Letting guests look at the menu

Guests get a door of their own too: it shows the menu and nothing else, can't change anything, and is closed unless Guest mode is on in Settings. Set `GUESTS_ADDRESS=0.0.0.0` and `GUESTS_URL` (such as `http://my-server.local:3070`), then run `docker compose --profile guests up -d --build`. Settings, then Share the app, shows a QR code for it.

## Connecting an AI assistant

Claude, Gemini, ChatGPT or any other assistant that takes [MCP](https://modelcontextprotocol.io) servers can see and change the kitchen. They connect from the internet, so there’s a door just for them: a second container that serves only the connector and its sign-in, never the app.

1. Give that door an HTTPS address, for example with a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) to `http://localhost:3061`. Don't point it at the app's own port.
2. Set `ASSISTANT_URL` to the address and run `docker compose --profile assistant up -d --build`.
3. In the app, open Settings, then Your assistant, and follow the steps there. Connecting takes a code that only the app shows, works once and runs out after 10 minutes.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
