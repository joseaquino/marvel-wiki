# Marvel Wiki App

This application is an interactive explorer into the different characters, comics and stories
that exist inside the Marvel universe. It allows you to view details of each character and comic
and be able to even bookmark your favourite ones to keep them stored separately.

The application uses the Marvel API for all the requests of information related to a character,
comic or story.

It is built using the Next.js framework to be able to have Server Side Rendering (SSR) of the application
and improve the performace delivery of it.

## Run locally

Use the Node version in `.nvmrc` and the npm version in `package.json`.

```sh
nvm install
npm install --global --ignore-scripts npm@12.2.3
npm ci --ignore-scripts
npm run lint
npm test
npm run dev
```

Marvel sunset the developer portal. Use the [fixture smoke test](docs/dependency-security-audit.md#repeat-the-standalone-smoke-check)
to exercise the catalog locally.

To configure the legacy integration, copy `.env.sample` to `.env.local` and set `MARVEL_PUBLIC_KEY` and
`MARVEL_PRIVATE_KEY` before starting the app. Both keys are read by the server.
Visit http://localhost:3000 to browse. Catalog pages show an unavailable message
when the keys are missing or the gateway fails. Bookmarks are stored in the browser.

## Build and run the standalone image

```sh
docker build -t marvel-wiki:local .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.local marvel-wiki:local
```

The build runs lint, tests, and the production build. Supply credentials through
the runtime environment or your deployment secret store. Keep them out of build
arguments, image layers, and source control.

See [the dependency and security audit](docs/dependency-security-audit.md) for
the fixture smoke test and release verification evidence.

## App folder structure

This is a breakdown of the function of each folder in the proyect and what you can find in them.

```
marvel-wiki
└─ assets     // Stores images, styles, fonts and other public resorces 
│             // that will be pre-processed, like image optimization
│
└ components // Location for all reusable React components that are used
│            // throught the app
│
└ pages      // All files of routes that will be server by the Next.js server
│
└ services   // All data handling functions and React custom hooks
│
└ public     // Files which get statically served by the Next.js server
```
