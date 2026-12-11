# PopCard

Design a pop-out greeting card by chatting, preview it opening in animated 3D, then pay once and download a print-at-home PDF to cut, fold and glue yourself. Live at https://popcard.art.

## Product
- Free: chat design, templates, text editing, animated 3D preview.
- Paid (A$5.95, GST inclusive, set in `src/pricing.js`): a 4-page A4 PDF built in the browser: (1) print settings and assembly guide, (2) outside and (3) inside of the card, printed back to back, (4) the pop-up pieces with cut lines (solid red) and fold lines (dashed blue) and glue distances in mm. Folded card is 189 x 135 mm.
- It is a make-it-yourself design, not a shipped product. Say so wherever it is sold.

## Stack
- Vanilla JS + Vite, three.js for the 3D card. Card art is drawn on 2D canvases and reused for the print pages (`src/printExport.js`, `src/download.js`, minimal PDF writer in `src/pdf.js`).
- Chat design: Claude edits the card through one `update_card` tool (artifact `sample` capability). Outside Claude a keyword designer stands in.
- Cloudflare Worker (`worker/index.js`) serves the site and two endpoints: `POST /api/checkout` (Stripe Checkout Session) and `GET /api/verify?session=cs_...` (asks Stripe whether it was paid).

## Payment flow
Download button -> `/api/checkout` -> Stripe -> back to `/?paid=<session>` -> page restores the design, asks `/api/verify`, then builds and saves the PDF. The paid session and a hash of the design are kept in localStorage so the same design can be re-downloaded. The PDF is generated client-side, so the paywall is a soft one: a determined user can run the code themselves. That trade-off is accepted at this price.

Worker secret required: `STRIPE_SECRET_KEY` (a restricted key with Checkout Sessions write is enough). Until it is set the API answers 503 and the page says payments are not switched on yet.

## Run
    npm install
    npm run dev      # app on :5173 (payment endpoints need the Worker: npx wrangler dev)
    npm test
    npm run build    # dist/

## Deploy
Cloudflare Workers with static assets (`wrangler.jsonc`), built by Cloudflare Workers Builds from this repo on every push to `main`. The Worker attaches popcard.art and www.popcard.art and redirects www to the apex.

See `DESIGN.md` for the design system.
