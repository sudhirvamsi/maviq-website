# MAVIQ website

Static React site for the MAVIQ Android app. Every push to `main` publishes it to GitHub Pages.

    npm install
    npm run dev      # work on it
    npm run build    # finished site in dist/

- Texts, links and the Google Play address: `src/content.js`
- Own domain: set it under Settings > Pages, then change the address in `index.html`
- 3D: `src/world.js` (scenes and scrolling), `src/props.js` (one animated object per feature), `src/tiles.js` (the services as bubbles), `src/sky.js` (the lake, the deep and the night, one shader), `src/phoneModel.js` (the phone)
- App screens: put them in `render/screens`, then `cd render && npm install && npm run screens` (needs Chrome)
- Still pictures for browsers without 3D: with `npm run dev` running, `cd render && npm run shots`
