import re
P = '/root/popcard/'
c = open('/mnt/project-files/popcard-directions/project/C-Playground.dc.html').read()
svg = re.search(r'<svg role="img".*?</svg>', c, re.S).group(0)
svg = re.sub(r'width="\d+" height="\d+" style="[^"]*"', 'width="100%" style="position:relative;display:block;max-width:470px"', svg, count=1)
def icon(path):
    return '<svg aria-hidden="true" viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="#14141f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="%s"></path></svg>' % path
STEPS = [("Describe it","Tell the designer who the card is for and what they love. It drafts the whole card, and you keep refining it in chat.","M6 10h36v22H24l-9 8v-8H6z","#b9a7ff"),
         ("Watch it pop","Your card opens in 3D so you can see the fold and the pop-out rise. Turn it around, or play the animation.","M24 6l16 8v20l-16 8-16-8V14zM8 14l16 8 16-8M24 22v20","#7ee0c3"),
         ("Order a print","Pick a size, add an address and place the order. A print partner makes your card and posts it.","M6 16l18-8 18 8v20l-18 8-18-8zM6 16l18 8 18-8M24 24v20","#ff8fc2")]
steps = ''.join('<div class="step"><span class="ico" style="background:%s">%s</span><h3>%s</h3><p>%s</p></div>' % (col, icon(p), t, d) for t, d, p, col in STEPS)


d = re.search(r'<svg role="img".*?</svg>', c, re.S).group(0)
d = re.sub(r'width="\d+" height="\d+" style="[^"]*"', 'width="100%" style="position:relative;display:block;max-width:520px"', d, count=1)
def wrap(pat, cls, s):
    m = re.search(pat, s, re.S)
    assert m, pat
    return s[:m.start()] + '<g class="%s">' % cls + m.group(0) + '</g>' + s[m.end():]
d = wrap(r'<polygon points="105,28.*?</polygon>\s*<g fill="#ffd1e6">.*?</g>', 'lid', d)
d = wrap(r'<g stroke="#14141f" stroke-width="3" fill="none">.*?</g>\s*<g stroke="#14141f" stroke-width="4"><ellipse.*?</g>', 'bal', d)
d = wrap(r'<path d="M98,262.*?</path>', 'hill', d)
d = wrap(r'<g stroke="#14141f" stroke-width="4" stroke-linejoin="round"><rect x="232".*?</g>\s*<path d="M234,222.*?</path>\s*<g fill="#ff6b6b".*?</g>', 'cake', d)
d = wrap(r'<g transform="translate\(270 306\).*?</g>', 'msg', d)
d = d.replace('<svg role="img" aria-label="An open pop-out birthday card with balloons and a cake"', '<svg aria-hidden="true"')
def rep(x, old, new):
    assert old in x, old
    return x.replace(old, new, 1)
d = rep(d, '<polygon points="70,210 470,210 530,335 10,335" fill="#ffe9a8"', '<polygon points="70,210 470,210 530,335 10,335" style="fill:var(--base)"')
d = rep(d, '<polygon points="105,28 435,28 470,210 70,210" fill="#ffffff"', '<polygon points="105,28 435,28 470,210 70,210" style="fill:var(--lid)"')
d = rep(d, '<ellipse cx="170" cy="96" rx="22" ry="26" fill="#ff6b6b">', '<ellipse cx="170" cy="96" rx="22" ry="26" style="fill:var(--b1)">')
d = rep(d, '<ellipse cx="225" cy="66" rx="20" ry="24" fill="#2b50ff">', '<ellipse cx="225" cy="66" rx="20" ry="24" style="fill:var(--b2)">')
d = rep(d, '<ellipse cx="335" cy="72" rx="22" ry="26" fill="#b9a7ff">', '<ellipse cx="335" cy="72" rx="22" ry="26" style="fill:var(--b3)">')
d = rep(d, '<ellipse cx="385" cy="102" rx="20" ry="24" fill="#7ee0a0">', '<ellipse cx="385" cy="102" rx="20" ry="24" style="fill:var(--b4)">')
d = rep(d, 'L452,262 Z" fill="#7ee0c3"', 'L452,262 Z" style="fill:var(--hill)"')
m = re.search(r'<g class="msg">.*?</g></g>', d, re.S)
assert m
msg = '<g class="msg"><rect class="hl" x="112" y="270" width="316" height="62" rx="10" fill="#ffd23f" opacity="0"></rect><g transform="translate(270 289) scale(1 0.9)" text-anchor="middle" font-family="\'Baloo 2\',sans-serif" font-weight="700"><text id="dL1" y="0" font-size="17" fill="#14141f"></text><text id="dL2" y="20" font-size="17" fill="#14141f"></text><text id="dSign" y="41" font-size="16" fill="#c2185b"></text></g></g>'
d = d[:m.start()] + msg + d[m.end():]
import math
def star(cx, cy, r):
    pts = []
    for i in range(10):
        ang = i / 10 * 2 * math.pi - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.45
        pts.append('%.1f,%.1f' % (cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    return '<polygon points="%s"></polygon>' % ' '.join(pts)
stars = '<g class="stars" fill="#ffd23f" stroke="#14141f" stroke-width="3" stroke-linejoin="round">' + ''.join(star(*p) for p in [(140,62,12),(285,44,13),(415,62,11),(118,135,10),(270,128,11),(405,150,10)]) + '</g>'
d = d.replace('</svg>', stars + '</svg>')
how = """<section class="band" id="how">
        <h2>Watch a card come to life</h2>
        <div class="demo" id="demo" role="img" aria-label="Animated demo: you describe a card in the chat, and the card's words and colours change with every message, then you order a print.">
          <div class="demo-bar"><i></i><i></i><i></i><span>PopCard</span></div>
          <div class="demo-main">
            <div class="d-chat">
              <div class="d-log" id="dLog"></div>
              <div class="d-input"><span id="dTyping"></span><b class="caret"></b><span class="d-send"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M3 20.5 21 12 3 3.5V10l12 2-12 2z"></path></svg></span></div>
            </div>
            <div class="d-stage">
              <div class="demo-disc"></div>
              <div class="d-empty" id="dEmpty">Your card appears here</div>
              <div class="d-cover" id="dCover"><div class="cv-frame"><span class="cv-dot"></span><span class="cv-title" id="dTitle"></span></div><small>Cover</small></div>
              __DEMOSVG__
              <div class="d-tag">Inside message</div>
              <div class="d-toast" id="dToast"><svg aria-hidden="true" viewBox="0 0 48 48" width="28" height="28" fill="none" stroke="#14141f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 25l9 9 16-18"></path></svg>Order placed!</div>
              <div class="confetti" id="dConf"></div>
              <button type="button" class="btn blue big d-cta" id="dCta">Your turn: start creating</button>
            </div>
          </div>
          <div class="demo-prog"><span id="demoProg"></span></div>
        </div>
        <div class="steps">__STEPS__</div>
      </section>"""
how = how.replace('__DEMOSVG__', d)

html = '''<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PopCard: design pop-out greeting cards in 3D</title>
    <meta name="description" content="Design a pop-out greeting card by chatting. Pick a template, edit the words, watch it open in 3D, then order printed copies." />
    <link rel="canonical" href="https://popcard.30products30days.com/" />
    <meta name="theme-color" content="#ffd23f" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="PopCard" />
    <meta property="og:title" content="PopCard: design pop-out greeting cards in 3D" />
    <meta property="og:description" content="Design a pop-out greeting card by chatting. Pick a template, edit the words, watch it open in 3D, then order printed copies." />
    <meta property="og:url" content="https://popcard.30products30days.com/" />
    <meta property="og:image" content="https://popcard.30products30days.com/og-image.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="A yellow pop-out birthday card opening to reveal a balloon scene, with the text Make a card that jumps out." />
    <meta property="og:locale" content="en_AU" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="PopCard: design pop-out greeting cards in 3D" />
    <meta name="twitter:description" content="Design a pop-out greeting card by chatting. Pick a template, edit the words, watch it open in 3D, then order printed copies." />
    <meta name="twitter:image" content="https://popcard.30products30days.com/og-image.png" />
    <meta name="twitter:image:alt" content="A yellow pop-out birthday card opening to reveal a balloon scene." />
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://popcard.30products30days.com/#site","url":"https://popcard.30products30days.com/","name":"PopCard","description":"Design a pop-out greeting card by chatting. Pick a template, edit the words, watch it open in 3D, then order printed copies.","inLanguage":"en-AU"},{"@type":"WebApplication","name":"PopCard designer","url":"https://popcard.30products30days.com/","applicationCategory":"DesignApplication","operatingSystem":"Any","browserRequirements":"Requires JavaScript and WebGL","offers":{"@type":"Offer","price":"9.95","priceCurrency":"AUD"},"isPartOf":{"@id":"https://popcard.30products30days.com/#site"}}]}</script>
    <meta name="claude:search" content="A bold, sticker-style pop-out greeting card maker. Describe the card you want in a chat, pick from ready-made templates, edit the words, and watch it open in an animated 3D preview before ordering printed copies. Playful yellow, coral and blue look with thick outlines." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="home">
      <header class="hbar">
        <div class="logo">PopCard!</div>
        <a href="#how" class="hlink">How it works</a>
        <a href="#hTemplates" class="hlink">Templates</a>
        <button class="btn blue" id="homeStart">Start designing</button>
      </header>

      <section class="hero">
        <div class="hero-text">
          <h1>Make a card that jumps out!</h1>
          <form class="prompt" id="homeForm">
            <label for="homePrompt">What card do you want to make?</label>
            <div class="prompt-row">
              <input id="homePrompt" autocomplete="off" placeholder="A birthday card for Sam, who loves cake" />
              <button class="btn blue">Design it</button>
            </div>
            <div class="chipset" id="homeChips">
              <button type="button">A get well soon card for Dad</button>
              <button type="button">Christmas card for the whole family</button>
              <button type="button">A thank-you card for my teacher</button>
            </div>
          </form>
        </div>
        <div class="hero-art"><div class="disc-lg"></div>__SVG__</div>
      </section>

      <section class="ticker" id="ticker" aria-label="Occasions"></section>

      __HOW__

      <section class="band" id="hTemplates">
        <h2>Pick a start</h2>
        <div class="homegrid" id="homeGrid"></div>
      </section>

      <section class="cta">
        <h2>Your next card should jump out</h2>
        <button class="btn blue big" id="ctaStart">Start designing</button>
      </section>

      <footer class="hfoot"><div class="logo-plain">PopCard!</div><a href="#how">How it works</a><a href="#hTemplates">Templates</a><span>Prototype build. Ordering is simulated.</span><a class="p30" href="https://30products30days.com" target="_blank" rel="noopener" aria-label="Part of 30 Products 30 Days"><b>★</b><span>Part of<br><strong>30 Products 30 Days</strong></span></a></footer>
    </div>

    <div id="app" hidden>
      <header class="topbar">
        <button class="logo" id="homeBtn" aria-label="PopCard home">PopCard!</button>
        <button id="newBtn" class="linkbtn">New card</button>
        <button id="orderBtn" class="btn blue">Order prints</button>
      </header>

      <main class="layout">
        <aside class="rail" aria-label="Templates">
          <div class="rail-title">Pick a start</div>
          <div class="rail-list" id="gallery"></div>
        </aside>

        <section class="stage" aria-label="3D preview">
          <div class="disc"></div>
          <div id="viewport"></div>
          <div class="controls">
            <button id="closeBtn" class="pillbtn">Close</button>
            <input id="angle" type="range" min="0" max="95" value="95" aria-label="Open the card" />
            <button id="openBtn" class="pillbtn">Open</button>
            <button id="playBtn" class="btn blue small">Animate</button>
          </div>
          <p class="hint">Drag to turn · scroll to zoom</p>
        </section>

        <section class="chat" aria-label="Design tools">
          <div class="chat-head">Tell me your idea</div>
          <div class="tabs" role="tablist">
            <button role="tab" id="tabChat" aria-selected="true">Chat</button>
            <button role="tab" id="tabText" aria-selected="false">Edit text</button>
          </div>

          <form class="pane textpane" id="paneText" role="tabpanel" hidden autocomplete="off">
            <label>Cover title <input id="f_coverTitle" maxlength="40" /></label>
            <label>Cover subtitle <input id="f_coverSubtitle" maxlength="50" /></label>
            <label>Inside message <textarea id="f_message" rows="4" maxlength="160"></textarea></label>
            <div class="row">
              <label>Sign-off <input id="f_signoff" maxlength="30" /></label>
              <label>From <input id="f_signature" maxlength="30" /></label>
            </div>
            <p class="small">Editing the cover closes the card so you can see it; the inside fields open it again.</p>
          </form>

          <div class="pane" id="paneChat" role="tabpanel">
            <div class="log" id="log" aria-live="polite"></div>
            <div class="chips" id="chips"></div>
            <form class="composer" id="composer">
              <label class="photo" title="Add a cover photo">
                <input type="file" id="coverPhoto" accept="image/*" hidden />
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M4 5h3l2-2h6l2 2h3a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm8 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"/></svg>
                <span class="sr">Add cover photo</span>
              </label>
              <textarea id="input" rows="1" placeholder="Describe your card…" aria-label="Message"></textarea>
              <button class="send btn blue" id="sendBtn" aria-label="Send">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z"/></svg>
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>

    <dialog id="checkout">
      <form method="dialog" id="checkoutForm">
        <header>
          <h2>Order your cards</h2>
          <button value="cancel" class="ghost" formnovalidate aria-label="Close">✕</button>
        </header>
        <div class="checkout-body">
          <div class="preview-col">
            <img id="orderPreview" alt="Your card" />
            <p class="small">Printed and posted by <b id="providerName">…</b>. Print files are made from your design automatically.</p>
          </div>
          <div class="form-col">
            <fieldset>
              <legend>Card</legend>
              <label>Size <select id="product"></select></label>
              <div class="row">
                <label>Quantity <input id="quantity" type="number" min="1" max="500" value="1" /></label>
                <label>Shipping <select id="shipping"></select></label>
              </div>
            </fieldset>
            <fieldset>
              <legend>Deliver to</legend>
              <label>Full name <input name="name" required autocomplete="name" /></label>
              <label>Email <input name="email" type="email" required autocomplete="email" /></label>
              <label>Address <input name="line1" required autocomplete="address-line1" /></label>
              <div class="row">
                <label>City <input name="city" required autocomplete="address-level2" /></label>
                <label>State <input name="state" autocomplete="address-level1" /></label>
              </div>
              <div class="row">
                <label>Postcode <input name="postcode" required autocomplete="postal-code" /></label>
                <label>Country
                  <select name="countryCode" id="country" autocomplete="country">
                    <option value="AU" selected>Australia</option>
                    <option value="NZ">New Zealand</option>
                    <option value="GB">United Kingdom</option>
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                  </select>
                </label>
              </div>
            </fieldset>
            <div class="quote" id="quote">Working out the price…</div>
            <p class="small">Prototype: payment and printing are simulated, nothing is charged or sent.</p>
            <button id="placeOrder" class="btn blue wide" value="default">Place order</button>
            <p class="error" id="orderError"></p>
          </div>
        </div>
      </form>
      <div id="confirmation" hidden>
        <div class="done">🎉</div>
        <h2>Order placed</h2>
        <p>Order <b id="orderId"></b> is <span id="orderStatus"></span>.</p>
        <p>In the live version the printer emails tracking when it ships.</p>
        <button class="btn blue" id="doneBtn">Back to designing</button>
      </div>
    </dialog>

    <script type="module" src="/src/main.js"></script>
  </body>
</html>
'''
html = html.replace('__HOW__', how).replace('__SVG__', svg).replace('__STEPS__', steps)
open(P + 'index.html', 'w').write(html)
print(len(html))
