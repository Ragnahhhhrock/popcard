# PopCard

Design a greeting card by chatting, preview it opening in animated 3D with its pop-up elements, and order printed copies.

## Stack
- Vanilla JS + Vite, three.js for the 3D card. Card art is drawn on 2D canvases and reused for print files.
- Chat design: Claude edits the card through one `update_card` tool (artifact `sample` capability). Outside Claude a keyword designer stands in.
- `server/`: dependency-free Node API (`/api/products`, `/api/quote`, `/api/orders`) behind a print-provider interface: `MockProvider` (default) and `ProdigiProvider` (Prodigi API v4).

## Run
    npm install
    npm run server   # API on :8787 (PRINT_PROVIDER=mock|prodigi)
    npm run dev      # app on :5173
    npm run build    # dist/popcard.html, a single self-contained page

## Print-on-demand
None of the big POD APIs (Prodigi, Gelato, Printful, Printify, Gooten) sell die-cut pop-up cards; they print flat folded cards.
- Flat cards: Prodigi (API v4, sandbox, Australian production, greeting card SKUs). Set PRODIGI_API_KEY, PRODIGI_SKU_FLAT_5X7, etc.
- Pop-up cards: need a die-cut partner (a local digital print shop with a digital cutter, or a pop-up manufacturer). The app already generates flat pop-up pieces with cut and fold lines (`src/printExport.js`), so a partner can be added as another provider.

## Deploy (popcard.art)
Cloudflare Workers with static assets (`wrangler.jsonc`). Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds `dist/` and runs `wrangler deploy`. The Worker attaches `popcard.art` and `www.popcard.art` as custom domains (Cloudflare creates the DNS records on first deploy) and redirects www to the apex.

Repo secrets needed: `CLOUDFLARE_API_TOKEN` (Workers edit + zone DNS edit for popcard.art) and `CLOUDFLARE_ACCOUNT_ID`.

## Payments (Stripe, off by default)
`worker/index.js` creates a Stripe Checkout Session for `POST /api/orders` once the `STRIPE_SECRET_KEY` Worker secret exists (`npx wrangler secret put STRIPE_SECRET_KEY`). Without it the app runs its simulated order flow. Do not enable it until a fulfilment partner is wired in and print files are stored (R2) and linked to the session; today the Checkout flow takes payment but does not send files to a printer.

See `DESIGN.md` for the design system.
