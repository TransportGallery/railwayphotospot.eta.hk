# MTR Live Arrivals

A simple live MTR arrival dashboard for Hong Kong using the government open-data API.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

The Node.js server proxies `/api/schedule` requests to the Hong Kong government MTR schedule endpoint to avoid browser CORS restrictions.