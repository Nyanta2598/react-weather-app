# Worldwide Weather

A dark-glass weather observatory built with React 19 and Vite, featuring worldwide place search, saved stations, map coordinate inspection, browser geolocation, live atmospheric lighting, 24-hour temperature trajectory, and a 7-day outlook over keyless vector maps.

## Run locally

```sh
npm install
npm start
```

Other scripts:

- `npm run build` — build the production bundle into `dist/`
- `npm test` — run Vitest + React Testing Library tests
- `npm run lint` — run ESLint across the project

## Data sources

- Weather forecasts: [Open-Meteo](https://open-meteo.com/). The app uses its public forecast API and does not require an API key for non-commercial use.
- Place search: [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), using location data based on GeoNames.
- Map: [OpenFreeMap](https://openfreemap.org/) vector tiles, with OpenMapTiles and OpenStreetMap attribution shown on the map. No map API key is required.

Saved stations and unit/atmosphere preferences are stored in this browser. The location button uses the browser's location permission.

## Agent skills

The [MengTo/Skills collection](https://github.com/MengTo/Skills) is included as a Git submodule at `vendor/MengToSkills`. To fetch it with a fresh clone, use `git clone --recurse-submodules`. In an existing checkout, run `git submodule update --init --recursive`.
