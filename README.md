# PopCard

Design a pop-out greeting card by chatting, preview it opening in animated 3D, then pay once and download a print-at-home PDF to cut, fold and glue yourself. Live at https://popcard.30products30days.com.

## Product
- Free: chat design, templates, text editing, animated 3D preview, and the print-at-home PDF download.
- The PDF is 4 A4 pages built in the browser: (1) print settings and assembly guide, (2) outside and (3) inside of the card, printed back to back, (4) the pop-up pieces with cut lines (solid red), fold lines (dashed blue) and glue distances in mm. Folded card is 189 x 135 mm.
- Optional "buy me a coffee" tip: A$5 one-off via Stripe Checkout (`src/pricing.js`). It is a tip, nothing is gated behind it.
- It is a make-it-yourself design, not a shipped product. Say so wherever it is offered.

## Stack
- Vanilla JS + Vite, three.js for the 3D card. Card art is drawn on 2D canvases and reused for the print pages (`src/printExport.js`, `src/download.js`, minimal PDF writer in `src/pdf.js`).
- Chat design: Claude edits the card through one `update_card` tool (artifact `sample` capability). Outside Claude a keyword designer stands in.
- Cloudflare Worker (`worker/index.js`) serves the site and two endpoints, `POST /api/donate` and `GET /api/verify` (tip only).

## Tip flow
Coffee button -> `POST /api/donate` -> Stripe Checkout -> back to `/?thanks=<session>` -> page asks `GET /api/verify` (Stripe, never trusts the client) and shows a thank-you plus the GA4 `purchase` event. Worker secret `STRIPE_SECRET_KEY` (restricted key, Checkout Sessions write); without it the tip endpoints answer 503 and the page says so.

## Run
    npm install
    npm run dev      # app on :5173 (payment endpoints need the Worker: npx wrangler dev)
    npm test
    npm run build    # dist/

## Deploy
Cloudflare Workers with static assets (`wrangler.jsonc`), built by Cloudflare Workers Builds from this repo on every push to `main`. The Worker attaches the custom domain popcard.30products30days.com (a subdomain of the 30 Products 30 Days zone).

See `DESIGN.md` for the design system.
