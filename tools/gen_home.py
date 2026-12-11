import re, json
D = '/mnt/project-files/popcard-directions/project/'
def svg_of(fname, w, h, extra=''):
    s = open(D + fname).read()
    m = re.search(r'<svg role="img".*?</svg>', s, re.S)
    svg = m.group(0)
    svg = re.sub(r'width="\d+" height="\d+" style="[^"]*"', 'width="%d" height="%d" style="%s"' % (w, h, extra), svg, count=1)
    return svg

TPL = [("Birthday","#fff6e9","#ff6b6b"),("Christmas","#f4fbf6","#c0392b"),("Get well soon","#f2f8ff","#f5a524"),("Thank you","#fffbea","#e8a317"),("Anniversary","#fff1f3","#e63965"),("Mother’s Day","#fff4f6","#ec6a9a"),("Summer holiday","#fffaf0","#ff7043"),("New baby","#f4faf8","#5bb5a2")]
STEPS = [("Describe it","Tell the designer who the card is for and what they love. It drafts the whole card, and you keep refining it in chat.","M6 10h36v22H24l-9 8v-8H6z"),
         ("Watch it pop","Your card opens in 3D so you can see the fold and the pop-out rise. Turn it around, or play the animation.","M24 6l16 8v20l-16 8-16-8V14zM8 14l16 8 16-8M24 22v20"),
         ("Order a print","Pick a size, add an address and place the order. A print partner makes your card and posts it.","M6 16l18-8 18 8v20l-18 8-18-8zM6 16l18 8 18-8M24 24v20")]
def icon(path, color, size=48):
    return '<svg aria-hidden="true" viewBox="0 0 48 48" width="%d" height="%d" fill="none" stroke="%s" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="%s"></path></svg>' % (size, size, color, path)

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="%s" rel="stylesheet">
<style>
body{margin:0}
button,input{font-family:inherit}
</style>
</helmet>
'''
TAIL = '''</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":%d}}'>
class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
</script>
</body>
</html>
'''

# ---------------- A: Paper Workshop ----------------
def a_cards():
    out = []
    for n, paper, acc in TPL:
        out.append('<a href="#templates" style="display:block;text-decoration:none;color:#2b1d33;background:#fffdfa;border:1px solid #e8dfd6;border-radius:16px;overflow:hidden"><div style="height:170px;box-sizing:border-box;background:%s;padding:14px"><div style="height:100%%;box-sizing:border-box;border:2px solid %s;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px"><span style="width:46px;height:46px;border-radius:50%%;background:%s"></span><span style="font-family:Fraunces,Georgia,serif;font-weight:600;font-size:20px;color:#2b1d33">%s</span></div></div><div style="padding:12px 16px"><div style="font-weight:700;font-size:16px">%s</div><div style="font-size:14px;color:#6f6378">Pop-out card</div></div></a>' % (paper, acc, acc, n, n))
    return ''.join(out)
def a_steps():
    out = []
    for t, d, p in STEPS:
        out.append('<div style="flex:1;min-width:0">%s<h3 style="margin:16px 0 8px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:26px;line-height:1.15">%s</h3><p style="margin:0;font-size:17px;color:#4d3f57">%s</p></div>' % (icon(p, '#d6336c'), t, d))
    return ''.join(out)
BTN_A = 'display:inline-flex;align-items:center;justify-content:center;min-height:52px;box-sizing:border-box;padding:0 28px;border-radius:999px;text-decoration:none;font-weight:700;font-size:17px'
a = HEAD % ('Paper Workshop homepage', 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Nunito+Sans:wght@400;600;700&display=swap')
a += '<div style="width:100%;background:#f7f3ee;color:#2b1d33;font-family:\'Nunito Sans\',system-ui,sans-serif;font-size:17px;line-height:1.55">\n'
a += '<header style="height:72px;box-sizing:border-box;display:flex;align-items:center;gap:28px;padding:0 80px;background:#fffdfa;border-bottom:1px solid #e8dfd6"><div style="display:flex;align-items:center;gap:10px;margin-right:auto;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:26px;line-height:1"><span style="display:block;width:14px;height:14px;background:#d6336c;border-radius:3px;transform:rotate(45deg)"></span>PopCard</div><a href="#how" style="color:#2b1d33;text-decoration:none;font-size:16px">How it works</a><a href="#templates" style="color:#2b1d33;text-decoration:none;font-size:16px">Templates</a><a href="#start" style="%s;background:#d6336c;color:#ffffff;min-height:44px;font-size:15px">Start designing</a></header>\n' % BTN_A
a += '<section style="display:flex;align-items:center;gap:48px;padding:64px 80px"><div style="flex:1;min-width:0"><h1 style="margin:0;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:60px;line-height:1.05;text-wrap:balance">Design a pop-out card by chatting</h1><p style="margin:20px 0 28px;font-size:20px;color:#4d3f57;max-width:480px">Describe the card you want, watch it open in 3D, then order a printed copy. Birthdays, Christmas, get well soon and more.</p><div style="display:flex;gap:12px;flex-wrap:wrap"><a href="#start" style="%s;background:#d6336c;color:#ffffff">Start designing</a><a href="#templates" style="%s;background:#fffdfa;color:#2b1d33;border:1px solid #e8dfd6">Browse templates</a></div><p style="margin:16px 0 0;font-size:14px;color:#6f6378">Prototype: ordering is simulated.</p></div><div style="width:560px;flex:none;height:520px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#ece6dc;border-radius:24px">%s</div></section>\n' % (BTN_A, BTN_A, svg_of('Main.dc.html', 520, 385))
a += '<section id="how" style="box-sizing:border-box;padding:72px 80px;background:#fffdfa;border-top:1px solid #e8dfd6;border-bottom:1px solid #e8dfd6"><h2 style="margin:0 0 40px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:38px;line-height:1.1">From idea to a card in the post</h2><div style="display:flex;gap:48px">%s</div></section>\n' % a_steps()
a += '<section id="templates" style="padding:72px 80px"><h2 style="margin:0 0 8px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:38px;line-height:1.1">Start from a template</h2><p style="margin:0 0 32px;font-size:18px;color:#4d3f57">Every design is a pop-out card, and every word can be changed.</p><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px">%s</div></section>\n' % a_cards()
a += '<section id="start" style="padding:80px;background:#d6336c;text-align:center;color:#ffffff"><h2 style="margin:0 0 12px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:46px;line-height:1.1">Your next card should stand up</h2><p style="margin:0 auto 28px;font-size:19px;max-width:520px">Tell the designer what you have in mind. The first draft takes seconds.</p><a href="#start" style="%s;background:#ffffff;color:#a8204f">Start designing</a></section>\n' % BTN_A
a += '<footer style="display:flex;align-items:center;gap:28px;padding:48px 80px;background:#2b1d33;color:#e9dff0;font-size:15px"><div style="margin-right:auto;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:22px;color:#ffffff">PopCard</div><a href="#how" style="color:#e9dff0">How it works</a><a href="#templates" style="color:#e9dff0">Templates</a><span>Prototype build</span></footer>\n</div>\n'
a += TAIL % 2360
open(D + 'A-Home.dc.html', 'w').write(a)

# ---------------- B: Midnight Studio ----------------
def b_cards():
    out = []
    for n, paper, acc in TPL:
        out.append('<a href="#templates" style="flex:none;width:240px;scroll-snap-align:start;text-decoration:none;color:#ece9ff"><div style="height:300px;box-sizing:border-box;background:%s;border-radius:18px;padding:14px"><div style="height:100%%;box-sizing:border-box;border:2px solid %s;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px"><span style="width:60px;height:60px;border-radius:50%%;background:%s"></span><span style="font-family:\'Space Grotesk\',sans-serif;font-weight:600;font-size:21px;color:#1b1530">%s</span></div></div><div style="padding:10px 4px 0;font-weight:500;font-size:16px">%s</div></a>' % (paper, acc, acc, n, n))
    return ''.join(out)
def b_steps():
    out = []
    for t, d, p in STEPS:
        out.append('<div style="flex:1;min-width:0;box-sizing:border-box;padding:32px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:22px">%s<h3 style="margin:18px 0 8px;font-family:\'Space Grotesk\',sans-serif;font-weight:600;font-size:24px;line-height:1.15">%s</h3><p style="margin:0;font-size:16px;color:#b9b3e0">%s</p></div>' % (icon(p, '#f5c76b'), t, d))
    return ''.join(out)
BTN_B = 'display:inline-flex;align-items:center;justify-content:center;min-height:52px;box-sizing:border-box;padding:0 28px;border-radius:12px;text-decoration:none;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:17px'
b = HEAD % ('Midnight Studio homepage', 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap')
b += '<div style="width:100%;background:#0a0914;color:#ece9ff;font-family:Inter,system-ui,sans-serif;font-size:16px;line-height:1.55">\n'
b += '<section style="background:radial-gradient(ellipse at 50%% 72%%,#3b2f78 0%%,#17142f 50%%,#0a0914 100%%);text-align:center;padding-bottom:24px"><header style="height:72px;box-sizing:border-box;display:flex;align-items:center;gap:28px;padding:0 80px;text-align:left"><div style="display:flex;align-items:center;gap:10px;margin-right:auto;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:24px"><span style="display:block;width:12px;height:12px;border-radius:50%%;background:#f5c76b;box-shadow:0 0 16px #f5c76b"></span>PopCard</div><a href="#how" style="color:#b9b3e0;text-decoration:none;font-size:15px">How it works</a><a href="#templates" style="color:#b9b3e0;text-decoration:none;font-size:15px">Templates</a><a href="#start" style="%s;background:#f5c76b;color:#1b1530;min-height:44px;font-size:15px">Start designing</a></header>' % BTN_B
b += '<h1 style="margin:72px auto 0;max-width:900px;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:80px;line-height:1.02;letter-spacing:-0.02em;color:#f5f1ff;text-wrap:balance">Cards that stand up.</h1><p style="margin:20px auto 32px;max-width:620px;font-size:20px;color:#b9b3e0">Describe a card, watch it open in 3D under the lights, and order a printed pop-out copy.</p><div style="display:flex;gap:12px;justify-content:center"><a href="#start" style="%s;background:#f5c76b;color:#1b1530">Start designing</a><a href="#templates" style="%s;color:#ece9ff;border:1px solid rgba(255,255,255,0.28)">Browse templates</a></div><div style="margin-top:24px">%s</div></section>\n' % (BTN_B, BTN_B, svg_of('B-Midnight.dc.html', 800, 593, 'display:block;margin:0 auto'))
b += '<section id="templates" style="padding:72px 0 72px 80px"><div style="padding-right:80px;margin-bottom:32px"><h2 style="margin:0 0 8px;font-family:\'Space Grotesk\',sans-serif;font-weight:600;font-size:40px;line-height:1.1">Ready-made templates you can edit</h2><p style="margin:0;font-size:18px;color:#b9b3e0">Scroll to see more. Every one is a pop-out card.</p></div><div style="display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px">%s</div></section>\n' % b_cards()
b += '<section id="how" style="padding:0 80px 72px"><h2 style="margin:0 0 32px;font-family:\'Space Grotesk\',sans-serif;font-weight:600;font-size:40px;line-height:1.1">How it works</h2><div style="display:flex;gap:24px">%s</div></section>\n' % b_steps()
b += '<section id="start" style="margin:0 80px 80px;box-sizing:border-box;padding:56px 64px;display:flex;align-items:center;gap:32px;border-radius:28px;border:1px solid rgba(255,255,255,0.14);background:linear-gradient(135deg,#3b2f78,#17142f)"><div style="flex:1;min-width:0"><h2 style="margin:0 0 8px;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:44px;line-height:1.05">Make the pop-out yours</h2><p style="margin:0;font-size:18px;color:#d4cff5">Tell the designer what you have in mind. The first draft takes seconds.</p></div><a href="#start" style="%s;background:#f5c76b;color:#1b1530;flex:none">Start designing</a></section>\n' % BTN_B
b += '<footer style="display:flex;align-items:center;gap:28px;padding:36px 80px;border-top:1px solid rgba(255,255,255,0.1);color:#b9b3e0;font-size:15px"><div style="margin-right:auto;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:20px;color:#ece9ff">PopCard</div><a href="#how" style="color:#b9b3e0">How it works</a><a href="#templates" style="color:#b9b3e0">Templates</a><span>Prototype build</span></footer>\n</div>\n'
b += TAIL % 2480
open(D + 'B-Home.dc.html', 'w').write(b)

# ---------------- C: Sticker Playground ----------------
INK = '#14141f'
def c_cards():
    out = []
    rot = [-1.5, 1, -1, 1.5]
    for i, (n, paper, acc) in enumerate(TPL):
        out.append('<a href="#templates" style="display:block;text-decoration:none;color:%s;background:%s;border:3px solid %s;border-radius:20px;box-shadow:5px 5px 0 %s;padding:14px;transform:rotate(%sdeg)"><div style="height:120px;display:flex;align-items:center;justify-content:center"><span style="width:78px;height:78px;border-radius:50%%;background:%s;border:3px solid %s"></span></div><div style="font-weight:800;font-size:22px;line-height:1.2">%s</div><div style="font-size:15px">Pop-out card</div></a>' % (INK, paper, INK, INK, rot[i % 4], acc, INK, n))
    return ''.join(out)
def c_steps():
    out = []
    cols = ['#b9a7ff', '#7ee0c3', '#ff8fc2']
    rot = [-1, 1, -1]
    for i, (t, d, p) in enumerate(STEPS):
        out.append('<div style="flex:1;min-width:0;box-sizing:border-box;background:#ffffff;border:3px solid %s;border-radius:22px;box-shadow:6px 6px 0 %s;padding:24px;transform:rotate(%sdeg)"><div style="width:76px;height:76px;border-radius:50%%;background:%s;border:3px solid %s;display:flex;align-items:center;justify-content:center">%s</div><h3 style="margin:16px 0 6px;font-weight:800;font-size:30px;line-height:1.1">%s</h3><p style="margin:0;font-size:18px">%s</p></div>' % (INK, INK, rot[i], cols[i], INK, icon(p, INK, 40), t, d))
    return ''.join(out)
BTN_C = 'display:inline-flex;align-items:center;justify-content:center;min-height:52px;box-sizing:border-box;padding:0 26px;border:3px solid %s;border-radius:14px;box-shadow:4px 4px 0 %s;text-decoration:none;font-weight:700;font-size:19px' % (INK, INK)
c = HEAD % ('Sticker Playground homepage', 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap')
c += '<div style="width:100%%;background:#ffd23f;color:%s;font-family:\'Baloo 2\',system-ui,sans-serif;font-size:18px;line-height:1.35">\n' % INK
c += '<header style="height:84px;box-sizing:border-box;display:flex;align-items:center;gap:24px;padding:0 40px"><div style="margin-right:auto;transform:rotate(-2deg);background:#ff8fc2;border:3px solid %s;border-radius:14px;box-shadow:4px 4px 0 %s;padding:2px 18px 0;font-weight:800;font-size:30px;line-height:1.3">PopCard!</div><a href="#how" style="color:%s;font-weight:600;font-size:18px">How it works</a><a href="#templates" style="color:%s;font-weight:600;font-size:18px">Templates</a><a href="#start" style="%s;background:#2b50ff;color:#ffffff">Start designing</a></header>\n' % (INK, INK, INK, INK, BTN_C)
c += '<section style="display:flex;align-items:center;gap:32px;padding:16px 40px 64px"><div style="flex:1;min-width:0"><h1 style="margin:0;font-weight:800;font-size:92px;line-height:0.95;text-wrap:balance">Make a card that jumps out!</h1><div style="margin-top:28px;box-sizing:border-box;background:#ffffff;border:3px solid %s;border-radius:22px;box-shadow:6px 6px 0 %s;padding:20px"><div style="font-weight:800;font-size:22px;margin-bottom:10px">What card do you want to make?</div><div style="display:flex;gap:12px"><input aria-label="Describe your card" placeholder="A birthday card for Sam, who loves cake" style="flex:1;min-width:0;box-sizing:border-box;height:56px;border:3px solid %s;border-radius:14px;padding:0 16px;font-size:18px;color:%s"><a href="#start" style="%s;background:#2b50ff;color:#ffffff;flex:none">Design it</a></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><span style="border:3px solid %s;border-radius:999px;padding:2px 14px;background:#ffe3ec;font-size:16px;font-weight:600">Get well soon for Dad</span><span style="border:3px solid %s;border-radius:999px;padding:2px 14px;background:#e9fbef;font-size:16px;font-weight:600">Christmas for the whole family</span><span style="border:3px solid %s;border-radius:999px;padding:2px 14px;background:#e6f2ff;font-size:16px;font-weight:600">Thank you, teacher</span></div></div></div><div style="width:500px;flex:none;height:500px;position:relative;display:flex;align-items:center;justify-content:center"><div style="position:absolute;inset:0;border-radius:50%%;background:#ff7a6b;border:3px solid %s;box-shadow:6px 6px 0 %s"></div><div style="position:relative">%s</div></div></section>\n' % (INK, INK, INK, INK, BTN_C, INK, INK, INK, INK, INK, svg_of('C-Playground.dc.html', 470, 348))
c += '<section style="background:%s;color:#ffd23f;padding:14px 40px;display:flex;gap:28px;flex-wrap:wrap;justify-content:center;font-weight:700;font-size:22px"><span>Birthday</span><span>Christmas</span><span>Get well soon</span><span>Thank you</span><span>Anniversary</span><span>Mother’s Day</span><span>Summer holiday</span></section>\n' % INK
c += '<section id="how" style="padding:72px 40px"><h2 style="margin:0 0 36px;font-weight:800;font-size:52px;line-height:1">How it works</h2><div style="display:flex;gap:28px">%s</div></section>\n' % c_steps()
c += '<section id="templates" style="padding:0 40px 80px"><h2 style="margin:0 0 32px;font-weight:800;font-size:52px;line-height:1">Pick a start</h2><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:28px">%s</div></section>\n' % c_cards()
c += '<section id="start" style="margin:0 40px 64px;box-sizing:border-box;padding:56px;background:#ff8fc2;border:3px solid %s;border-radius:28px;box-shadow:8px 8px 0 %s;display:flex;align-items:center;gap:32px"><h2 style="margin:0;flex:1;min-width:0;font-weight:800;font-size:60px;line-height:1">Your next card should jump out</h2><a href="#start" style="%s;background:#2b50ff;color:#ffffff;flex:none;min-height:60px;font-size:22px">Start designing</a></section>\n' % (INK, INK, BTN_C)
c += '<footer style="display:flex;align-items:center;gap:28px;padding:32px 40px;border-top:3px solid %s;font-weight:600;font-size:17px"><div style="margin-right:auto;font-weight:800;font-size:26px">PopCard!</div><a href="#how" style="color:%s">How it works</a><a href="#templates" style="color:%s">Templates</a><span>Prototype build</span></footer>\n</div>\n' % (INK, INK, INK)
c += TAIL % 2240
open(D + 'C-Home.dc.html', 'w').write(c)

# ---------------- canvas.json ----------------
cj = json.load(open(D + 'canvas.json'))
cj['pages'] = [{"id": "app", "name": "Designer"}, {"id": "home", "name": "Homepage"}]
for k in ['Main.dc.html', 'B-Midnight.dc.html', 'C-Playground.dc.html']:
    cj['boards'][k]['page'] = 'app'
cj['notes']['t1']['page'] = 'app'
for k, x, h, t in [('A-Home.dc.html', 0, 2360, 'A · Paper Workshop homepage'), ('B-Home.dc.html', 1360, 2480, 'B · Midnight Studio homepage'), ('C-Home.dc.html', 2720, 2240, 'C · Sticker Playground homepage')]:
    cj['boards'][k] = {"x": x, "y": 0, "w": 1280, "h": h, "title": t, "page": "home", "expand": "fill"}
    if k not in cj['order']:
        cj['order'].append(k)
cj['notes']['t2'] = {"x": 0, "y": -260, "text": "PopCard: homepage layouts", "kind": "title1", "maxW": 4000, "page": "home"}
json.dump(cj, open(D + 'canvas.json', 'w'), separators=(',', ':'))
for f in ['A-Home', 'B-Home', 'C-Home']:
    print(f, len(open(D + f + '.dc.html').read()))
