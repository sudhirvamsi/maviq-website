# MAVIQ website

Static React site for the MAVIQ Android app. Every push to `main` publishes it to GitHub Pages.

    npm install
    npm run dev      # work on it
    npm run build    # finished site in dist/

- Texts, links and the Google Play address: `src/content.js`
- Own domain: set it under Settings > Pages, then change the address in `index.html`
- Product pictures: `cd render && npm install --legacy-peer-deps && npm run render` builds them in 3D from `public/screens` (needs Chrome on a Mac)
