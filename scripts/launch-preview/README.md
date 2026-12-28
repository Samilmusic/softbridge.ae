# The preview of the homepage opening

`npx vite build -c scripts/launch-preview/vite.config.ts` writes the opening and the three journeys to `dist-preview/`, without any server. Copy `public/media/desk`, `public/media/global`, `public/media/district` and `public/logo-sb.png` beside it. The simulator models are read as `<name>.glb.json` with the base64 text in `data`.
