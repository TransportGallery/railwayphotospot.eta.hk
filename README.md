# Hong Kong Railway Live

A static MTR arrival dashboard for Hong Kong. GitHub Pages serves the site and each page refresh requests current data directly from the government API.

## GitHub Pages deployment

The workflow in `.github/workflows/pages.yml` deploys the `public/` directory to GitHub Pages on every push to `main`.

Enable Pages in **Settings → Pages**, selecting **GitHub Actions** as the build and deployment source. The repository must be public on GitHub Free; private-repository Pages requires an eligible paid plan.

The browser calls the MTR API directly. If the API does not allow cross-origin browser requests (CORS), the live ETA features will need a separate server or proxy; GitHub Pages cannot run the Node.js API proxy.

## Features

- Line journey mode: choose a line, then a direction, and view ETA at every station.
- Station search mode: choose a line and station, then view UP and DOWN platform ETA.
- Photo spot mode: list spots by region or use the interactive map.

## Updating photo spots

Edit `public/data/photo-spots.json` in GitHub and commit the change. GitHub Actions will publish the updated list.

Each entry uses this format:

```json
{
  "id": "unique-id",
  "name": "Photo spot name",
  "region": "Kowloon",
  "area": "Kowloon Bay",
  "latitude": 22.32,
  "longitude": 114.21,
  "description": "",
  "platforms": [
    { "line": "KTL", "station": "KOB", "platform": "1" }
  ]
}
```