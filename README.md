# Recorder

A personal mobile-first recorder for meals and daily events. It has four screens: meal logging, other-things logging, calendar review, and a lightweight report view.

## Run Locally

```sh
npm install
npm run dev
```

Without `VITE_CONVEX_URL`, the app runs in local-storage mode so the interface is usable immediately.

## Convex

```sh
npm run dev:convex
```

After Convex is configured, put the deployment URL in `.env.local`:

```sh
VITE_CONVEX_URL=https://your-deployment.convex.cloud
```

Then run the UI with `npm run dev`, or use `npm run dev:full` to run both Vite and Convex together.

## Themes

Open any of these URLs to preview the five theme directions:

- `/?theme=1` Mint Ledger
- `/?theme=2` Ink Sunrise
- `/?theme=3` Plum Focus
- `/?theme=4` Paper Trail
- `/?theme=5` Night Market

The floating numbered buttons in the app switch between them too.
