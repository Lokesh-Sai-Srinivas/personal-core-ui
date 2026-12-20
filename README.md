# Personal Core UI

React and Vite frontend for Personal Core.

## Local development

Set `VITE_API_BASE_URL=http://localhost:8787` in `.env.local` to use the local Personal Core API, then run `npm run dev`.

## Production API configuration

Set `VITE_API_BASE_URL` to an empty string for the production build. The UI then uses same-origin relative paths for the Personal Core API.

The API Worker serves the UI from its configured static-assets directory while routing `/v1/*` and `/health` to the Worker. Build this project, then copy `dist` to that configured assets directory before deploying from the API Worker workspace. Do not commit the generated `dist` output or change Worker bindings while publishing UI assets.

The category JSON Schemas used by the forms are kept under `src/schemas` so this repository can build on its own. They mirror the API schemas and should stay aligned with them.
