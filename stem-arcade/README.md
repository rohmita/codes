# Taraka STEM Arcade

One-page 3D landing page. `index.html` is the finished page: a single offline file with three.js, fonts and game data inlined.

- `src/games.json`: the game list. Set `url` on a game and its launch window gets a real "Launch" button. `shot` is the camera used for its card picture.
- `src/worlds.js`: the four dioramas, plus each world's colors, lighting and layer labels.
- `src/shaders.js`: water, clouds, caustics, grid, leaf dapple and particles.
- `src/main.js`: scrolling, camera, card ring, filters and launch window.

Rebuild with `npm install && npm run build`.
