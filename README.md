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

## Payments and printing (off by default)
Flow: browser posts the order and PNG print files to `/api/orders` -> Worker stores them in R2 (`popcard-orders`) and creates a Stripe Checkout Session -> on `checkout.session.completed` the webhook `/api/stripe-webhook` sends the order to Prodigi (`ProdigiProvider`), which downloads the artwork from `/files/<name>`.

Worker secrets (`npx wrangler secret put NAME`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook endpoint `https://popcard.art/api/stripe-webhook`, event `checkout.session.completed`), `PRODIGI_API_KEY`, `PRODIGI_SKU_5X7`, `PRODIGI_SKU_A5`; optional `PRODIGI_ENV=live` (default sandbox). Without `STRIPE_SECRET_KEY` the app runs its simulated order flow. If the Prodigi key is missing, paid orders stay in R2 for manual fulfilment (the webhook returns 503 so Stripe retries).

Prodigi prints flat/folded cards only. The pop-up layers are stored as `files.popups` for a die-cut partner or manual kit. Verify the SKU and print-area layout in Prodigi sandbox before going live.

See `DESIGN.md` for the design system.
