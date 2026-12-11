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

## Orders (current behaviour: order requests, no payment)
Checkout sends an order REQUEST. `POST /api/orders` saves the print files and order JSON to R2 (`popcard-orders`) and emails the owner through the Worker's `MAIL` send_email binding. Nothing is charged. The customer is told we will email to confirm price and payment first, then the owner arranges fulfilment by hand.

Worker secret needed: `NOTIFY_TO` (the owner's inbox; must be a verified Email Routing destination; kept out of the public repo). Sender is hello@popcard.art. If the email fails the customer sees an error and is asked to email hello@popcard.art. No spam protection yet: add Cloudflare Turnstile before promoting the site.

## Automated payments and printing (OFF)
Flow: browser posts the order and PNG print files to `/api/orders` -> Worker stores them in R2 (`popcard-orders`) and creates a Stripe Checkout Session -> on `checkout.session.completed` the webhook `/api/stripe-webhook` sends the order to Prodigi (`ProdigiProvider`), which downloads the artwork from `/files/<name>`.

Worker secrets (`npx wrangler secret put NAME`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook endpoint `https://popcard.art/api/stripe-webhook`, event `checkout.session.completed`), `PRODIGI_API_KEY`, `PRODIGI_SKU_5X7`, `PRODIGI_SKU_A5`, `PRODIGI_SKU_SHEET` (a flat A4 print, used for the pop-up sheet and the assembly guide); optional `PRODIGI_ENV=live` (default sandbox). Without `STRIPE_SECRET_KEY` the app runs its simulated order flow. If the Prodigi key is missing, paid orders stay in R2 for manual fulfilment (the webhook returns 503 so Stripe retries).

## What the printer gets and what the customer receives
Sent to Prodigi per order, one copy per card: (1) the folded greeting card, artwork `outside` + `inside`; (2) the pop-up cut sheet `popups` (solid red cut lines, dashed blue fold lines, per-piece glue positions); (3) the A4 assembly guide `instructions` (needs `PRODIGI_SKU_SHEET`; items 2 and 3 are flat prints and may ship in separate parcels).

Received by the customer: a printed folded card plus a pop-up sheet and an assembly guide. It is a KIT, not a finished pop-out card: roughly 15 minutes with scissors and glue. This is stated on the homepage, in the checkout (notice plus a required acknowledgement tick box), on the order confirmation, in the Stripe line item name and in the guide itself. Keep that wording if you change the flow. The real fix is a die-cut partner who ships a finished pop-up.

Prodigi prints flat/folded cards only. Verify the SKU and print-area layout in Prodigi sandbox before going live.

See `DESIGN.md` for the design system.
