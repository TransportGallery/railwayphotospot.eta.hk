# MTR Live Arrivals

A simple live MTR arrival dashboard for Hong Kong using the government open-data API.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

The Node.js server proxies `/api/schedule` requests to the Hong Kong government MTR schedule endpoint to avoid browser CORS restrictions.

## Features

- Line journey mode: choose a line, then a direction, and view ETA at every station.
- Station search mode: choose a line and station, then view UP and DOWN platform ETA.
- Photo spot mode: list spots by region or use the interactive map.
- Protected photo spot admin: add, edit and delete spots with multiple line/station/platform selections.

## Admin setup

Set `ADMIN_PASSWORD` as an environment variable on the server. Use a long, unique password (for example, 24+ random characters).

Local development:

```bash
ADMIN_PASSWORD='replace-with-a-long-random-password' npm start
```

Do not add the real password to this repository or to a committed `.env` file. On a host, set it in the hosting platform's environment settings.