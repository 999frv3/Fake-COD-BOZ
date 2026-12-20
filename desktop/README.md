# CAL:BAZ desktop

The distributed desktop builds bundle Electron 45.6.1. To run this checkout with that version of Electron, stage the game inside the desktop application:

```sh
mkdir -p desktop/dist
cp index.html style.css data.js game.js renderer.js fsr1.js fsr1-LICENSE.txt *.webp *.woff2 barlow-OFL.txt desktop/dist/
cp -R arenas desktop/dist/
npx --yes --package=electron@45.6.1 electron desktop
```

In Graphics, set VSync to Off and the FPS limit to Uncapped to remove the game's frame cap.
