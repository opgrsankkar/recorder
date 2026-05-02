# Recorder

A personal mobile-first recorder for meals and daily events. It has four screens: meal logging, other-things logging, calendar review, and a lightweight report view.

## Run Locally

```sh
npm install
npm run dev
```

This starts:

- the React dev server on `http://localhost:5173`
- the local API server on `http://localhost:4100`

Configure the API server with `.env` values if you do not want the defaults:

```sh
cp .env.example .env
```

The default database connection is:

```sh
DATABASE_URL=postgresql://recorder:recorder@localhost:5432/recorder
```

## Docker Deployment

The production stack is designed to run as two local containers:

- `recorder-sankkar`: serves the built React app and the API
- `recorder-postgres`: stores entries in local PostgreSQL

Bring the stack up with:

```sh
docker compose up -d --build
```

The app listens on `http://localhost:4100` inside the host, which is the port Caddy should reverse proxy.

## Storage

Entries are stored only in your local PostgreSQL database. There is no cloud sync path in the current app architecture.

## Themes

Open any of these URLs to preview the five theme directions:

- `/?theme=1` Mint Ledger
- `/?theme=2` Ink Sunrise
- `/?theme=3` Plum Focus
- `/?theme=4` Paper Trail
- `/?theme=5` Night Market

The floating numbered buttons in the app switch between them too.
