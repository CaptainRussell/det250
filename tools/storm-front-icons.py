#!/usr/bin/env python3
"""Storm Front: drawn icons for the seven seats (the A5/A9 added 18 Dec 2026) and the planned branch, the 15 upgrades and the 3 one-time items.

Captain Russell, 13 Dec 2026: no career field badges for seats, upgrades or items; each one gets its own
picture that fits the role. Since 13 Dec 2026 also the five main effort focus areas (f-*). Writes 800 x 450 SVGs (16:9 like the photos) into storm-front/art/.
Run: python3 tools/storm-front-icons.py storm-front/art
"""
import math, os, sys

INK = "#eef0f4"
SEAT_TONE = {"jfacc": "#f1be48", "a2": "#3fc1ae", "a3": "#a984f0", "mob": "#7bcf6a", "a4": "#d9a15a", "a6": "#e07ad0", "a5": "#b9d45a", "item": "#9aa6bd"}

def star(cx, cy, ro, ri, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        r = ro if i % 2 == 0 else ri
        a = math.radians(rot + i * 180 / n)
        pts.append("%.1f,%.1f" % (cx + r * math.cos(a), cy + r * math.sin(a)))
    return " ".join(pts)

def gear(cx, cy, ro, ri, teeth=10):
    pts = []
    step = 360 / teeth
    for i in range(teeth):
        a0 = i * step
        for da, r in ((-step * .22, ri), (-step * .14, ro), (step * .14, ro), (step * .22, ri)):
            a = math.radians(a0 + da)
            pts.append("%.1f,%.1f" % (cx + r * math.cos(a), cy + r * math.sin(a)))
    return " ".join(pts)

JET = "150,28 164,104 268,166 268,186 164,172 160,226 198,254 198,268 150,258 102,268 102,254 140,226 136,172 32,186 32,166 136,104"
def jet(tx, ty, s, fill, stroke=INK, sw=6, dash=""):
    return '<g transform="translate(%s %s) scale(%s)"><polygon points="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"%s/></g>' % (
        tx, ty, s, JET, fill, stroke, sw / s, (' stroke-dasharray="%s"' % dash) if dash else "")

def missile(x, y, length, fill, ang=0):
    # a missile pointing right, base at (x, y)
    L = length
    return ('<g transform="translate(%s %s) rotate(%s)"><path d="M0 -9 H%s Q%s -9 %s 0 Q%s 9 %s 9 H0 Z" fill="%s" stroke="%s" stroke-width="4" stroke-linejoin="round"/>'
            '<path d="M8 -9 L-10 -24 L-2 -9 M8 9 L-10 24 L-2 9" fill="%s" stroke="%s" stroke-width="4" stroke-linejoin="round"/>'
            '<path d="M%s -9 L%s -20 L%s -9 M%s 9 L%s 20 L%s 9" fill="none" stroke="%s" stroke-width="4" stroke-linejoin="round"/></g>') % (
        x, y, ang, L - 22, L - 6, L + 6, L - 6, L - 22, fill, INK, fill, INK, L * .55, L * .62, L * .7, L * .55, L * .62, L * .7, INK)

def sat(cx, cy, s, fill, rot=-30):
    return ('<g transform="translate(%s %s) rotate(%s) scale(%s)"><rect x="-22" y="-26" width="44" height="52" rx="6" fill="%s" stroke="%s" stroke-width="5"/>'
            '<path d="M-22 0 H-38 M22 0 H38" stroke="%s" stroke-width="5"/>'
            '<rect x="-98" y="-20" width="60" height="40" rx="3" fill="none" stroke="%s" stroke-width="5"/><path d="M-78 -20 V20 M-58 -20 V20" stroke="%s" stroke-width="3"/>'
            '<rect x="38" y="-20" width="60" height="40" rx="3" fill="none" stroke="%s" stroke-width="5"/><path d="M58 -20 V20 M78 -20 V20" stroke="%s" stroke-width="3"/>'
            '<path d="M0 -26 V-44" stroke="%s" stroke-width="5"/><circle cx="0" cy="-48" r="6" fill="%s"/></g>') % (
        cx, cy, rot, s, fill, INK, INK, INK, INK, INK, INK, INK, fill)

S = 'fill="none" stroke="%s" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"' % INK
def sa(c):  # accent stroke
    return 'fill="none" stroke="%s" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"' % c

def icons():
    T = SEAT_TONE
    d = {}
    a = T["jfacc"]
    d["seat-jfacc"] = (a, '<circle cx="150" cy="150" r="118" %s/><circle cx="150" cy="150" r="92" %s stroke-dasharray="4 14"/>'
        '<path d="M150 14 V44 M150 256 V286 M14 150 H44 M256 150 H286" %s/>'
        '<polygon points="%s" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/>' % (S, S, S, star(150, 150, 70, 28), a, INK))
    a = T["a2"]
    d["seat-a2"] = (a, '<path d="M24 156 Q150 46 276 156 Q150 266 24 156 Z" %s/><circle cx="150" cy="156" r="46" fill="%s" stroke="%s" stroke-width="7"/>'
        '<circle cx="150" cy="156" r="17" fill="#10131c"/><circle cx="136" cy="142" r="7" fill="%s"/>'
        '<path d="M96 60 Q150 18 204 60 M72 34 Q150 -22 228 34" %s/>' % (S, a, INK, INK, sa(a)))
    a = T["a3"]
    d["seat-a3"] = (a, jet(32, 26, .8, a) + '<path d="M18 70 V18 H70 M230 18 H282 V70 M282 230 V282 H230 M70 282 H18 V230" %s/>'
        '<circle cx="150" cy="150" r="10" fill="%s"/>' % (S, INK))
    a = T["mob"]
    d["seat-mob"] = (a, '<circle cx="150" cy="168" r="104" %s/><ellipse cx="150" cy="168" rx="44" ry="104" %s/><path d="M46 168 H254 M64 116 H236 M64 220 H236" %s/>'
        '<path d="M30 130 Q150 -10 262 96" %s stroke-dasharray="2 20"/>' % (S, S, S, sa(a)) +
        '<g transform="translate(262 96) rotate(55)">' + '<g transform="translate(-36 -36) scale(.24)"><polygon points="%s" fill="%s" stroke="%s" stroke-width="22" stroke-linejoin="round"/></g></g>' % (JET, a, INK))
    a = T["a4"]
    d["seat-a4"] = (a, '<polygon points="%s" fill="none" stroke="%s" stroke-width="9" stroke-linejoin="round"/>' % (gear(150, 150, 132, 108, 12), INK) +
        '<rect x="96" y="104" width="108" height="92" rx="6" fill="%s" stroke="%s" stroke-width="7"/><path d="M96 134 H204 M150 104 V134" stroke="%s" stroke-width="7"/>' % (a, INK, INK))
    a = T["a6"]
    d["seat-a6"] = (a, sat(150, 110, 1.05, a) + '<path d="M40 286 V246 H110 V214 M260 286 V246 H190 V214 M150 286 V214" %s/>'
        '<circle cx="110" cy="214" r="9" fill="%s"/><circle cx="190" cy="214" r="9" fill="%s"/><circle cx="150" cy="214" r="9" fill="%s"/>' % (S, a, a, a))
    a = T["a5"]
    # A5/A9: a plan board with a dashed scheme of maneuver and a rising assessment chart
    d["seat-a5"] = (a, '<rect x="30" y="40" width="240" height="220" rx="16" %s/>'
        '<path d="M58 210 Q110 120 168 150 T242 74" %s stroke-dasharray="4 16"/><polygon points="242,56 262,84 230,88" fill="%s" stroke="%s" stroke-width="5" stroke-linejoin="round"/>'
        '<rect x="58" y="226" width="26" height="20" fill="%s"/><rect x="98" y="212" width="26" height="34" fill="%s"/><rect x="138" y="196" width="26" height="50" fill="%s"/>'
        '<circle cx="58" cy="210" r="10" fill="%s"/>' % (S, sa(a), a, INK, a, a, a, INK))
    d["branch"] = (a, '<path d="M40 230 H130 Q160 230 176 200 L214 120" %s/><path d="M130 230 H244" %s stroke-dasharray="4 16"/>'
        '<polygon points="200,98 240,100 226,138" fill="%s" stroke="%s" stroke-width="5" stroke-linejoin="round"/><polygon points="244,212 278,230 244,248" fill="%s" stroke="%s" stroke-width="5" stroke-linejoin="round"/>'
        '<circle cx="130" cy="230" r="16" fill="%s" stroke="%s" stroke-width="6"/>' % (S, sa(a), a, INK, INK, INK, a, INK))
    # ---- A2 upgrades
    a = T["a2"]
    d["u-sensor"] = (a, '<path d="M60 120 A110 110 0 0 0 200 260 Z" fill="%s" stroke="%s" stroke-width="7" stroke-linejoin="round"/>'
        '<path d="M130 190 L90 270 H170 Z" %s/><path d="M130 190 L196 124" %s/><circle cx="200" cy="120" r="10" fill="%s"/>'
        '<path d="M226 96 Q246 116 226 136 M244 70 Q284 116 244 162 M262 44 Q322 116 262 188" %s/>' % (a, INK, S, S, INK, sa(a)))
    d["u-sigint"] = (a, '<path d="M150 70 L100 286 M150 70 L200 286 M120 200 H180 M110 244 H190 M130 140 H170" %s/><circle cx="150" cy="60" r="14" fill="%s" stroke="%s" stroke-width="6"/>'
        '<path d="M108 30 Q88 60 108 90 M192 30 Q212 60 192 90 M76 8 Q46 60 76 112 M224 8 Q254 60 224 112" %s/>' % (S, a, INK, sa(a)))
    d["u-pattern"] = (a, jet(0, 20, .34, "none") + jet(96, 20, .34, "none") + jet(190, 136, .34, "none", dash="10 10") +
        '<path d="M226 176 L254 204 M254 176 L226 204" stroke="%s" stroke-width="10" stroke-linecap="round"/>' % a +
        '<circle cx="240" cy="188" r="74" fill="none" stroke="%s" stroke-width="12"/><path d="M186 240 L130 292" stroke="%s" stroke-width="22" stroke-linecap="round"/>' % (a, a))
    # ---- A3 upgrades
    a = T["a3"]
    d["u-lraam"] = (a, missile(18, 210, 110, a, -18) + '<path d="M150 166 Q210 120 248 128" %s stroke-dasharray="2 18"/>' % sa(a) +
        '<circle cx="262" cy="130" r="26" %s/><circle cx="262" cy="130" r="6" fill="%s"/><path d="M262 92 V108 M262 152 V168 M224 130 H240 M284 130 H300" %s/>' % (S, INK, S))
    d["u-pods"] = (a, '<rect x="20" y="132" width="150" height="56" rx="28" fill="%s" stroke="%s" stroke-width="7"/><circle cx="168" cy="160" r="22" fill="#10131c" stroke="%s" stroke-width="6"/>'
        '<path d="M60 132 V110 H110 V132" %s/>'
        '<circle cx="236" cy="160" r="46" %s/><path d="M236 98 V128 M236 192 V222 M174 160 H204 M268 160 H298" %s/><circle cx="236" cy="160" r="7" fill="%s"/>' % (a, INK, INK, S, sa(a), sa(a), a))
    d["u-mags"] = (a, "".join(missile(24, 64 + 58 * i, 220, a, 0) for i in range(4)) +
        '<path d="M14 36 V268 M286 36 V268" %s/>' % S)
    # ---- DIRMOBFOR upgrades
    a = T["mob"]
    d["u-boom"] = (a, jet(60, -10, .6, a) + '<path d="M150 146 L150 196" stroke="%s" stroke-width="12" stroke-linecap="round"/><path d="M134 170 H166" %s/>' % (INK, S) +
        jet(105, 200, .3, "none") +
        '<path d="M262 150 Q238 184 238 200 A24 24 0 0 0 286 200 Q286 184 262 150 Z" fill="%s" stroke="%s" stroke-width="5"/>' % (a, INK))
    d["u-lift"] = (a, '<rect x="40" y="120" width="120" height="120" rx="8" fill="%s" stroke="%s" stroke-width="7"/><path d="M40 160 H160 M100 120 V160" stroke="%s" stroke-width="7"/>'
        '<rect x="150" y="70" width="110" height="110" rx="8" fill="none" stroke="%s" stroke-width="7" stroke-dasharray="14 10"/>'
        '<text x="205" y="148" fill="%s" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="700" text-anchor="middle">x2</text>'
        '<path d="M30 270 H270 M240 250 L270 270 L240 290" %s/>' % (a, INK, INK, INK, a, S))
    d["u-farp"] = (a, '<path d="M10 250 Q50 230 90 250 T170 250 T250 250 T330 250" %s/><path d="M40 236 Q150 170 260 236 Z" fill="#2b3a2c" stroke="%s" stroke-width="7"/>' % (sa(a), INK) +
        '<rect x="112" y="62" width="76" height="130" rx="8" fill="%s" stroke="%s" stroke-width="7"/><rect x="126" y="80" width="48" height="34" rx="4" fill="#10131c"/>'
        '<path d="M188 100 H214 Q230 100 230 116 V176 Q230 190 216 190" %s/><path d="M210 186 L224 206" %s/>' % (a, INK, S, S))
    # ---- A4/A7 upgrades
    a = T["a4"]
    d["u-agile"] = (a, '<rect x="16" y="110" width="160" height="100" rx="8" fill="%s" stroke="%s" stroke-width="7"/>'
        '<path d="M176 140 H230 L266 178 V210 H176 Z" fill="none" stroke="%s" stroke-width="7" stroke-linejoin="round"/><path d="M196 148 H226 L248 176 H196 Z" fill="%s"/>'
        '<circle cx="66" cy="216" r="24" fill="#10131c" stroke="%s" stroke-width="7"/><circle cx="220" cy="216" r="24" fill="#10131c" stroke="%s" stroke-width="7"/>'
        '<text x="96" y="182" fill="#10131c" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="800" text-anchor="middle">+2</text>'
        '<path d="M30 80 H120 M60 56 H150" %s/>' % (a, INK, INK, INK, INK, INK, sa(a)))
    d["u-rrr"] = (a, '<path d="M100 290 L130 20 H170 L200 290 Z" fill="#2a2e38" stroke="%s" stroke-width="7" stroke-linejoin="round"/>' % INK +
        '<path d="M150 40 V70 M150 230 V262" stroke="%s" stroke-width="7" stroke-dasharray="14 12"/>' % INK +
        '<path d="M128 140 L142 120 L160 128 L176 116 L170 150 L178 170 L152 168 L134 178 Z" fill="%s" stroke="%s" stroke-width="5" stroke-linejoin="round"/>' % (a, INK) +
        '<g transform="translate(232 150) rotate(40)"><path d="M0 -70 V40" stroke="%s" stroke-width="16" stroke-linecap="round"/>'
        '<path d="M-22 -96 A26 26 0 1 0 22 -96 L12 -78 H-12 Z" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/></g>' % (INK, a, INK))
    d["u-erint"] = (a, '<path d="M40 270 H180 M70 270 L110 210 L150 270" %s/>' % S + missile(110, 210, 90, a, -60) +
        '<path d="M190 210 A100 100 0 0 0 110 110 M220 210 A130 130 0 0 0 110 80 M250 210 A160 160 0 0 0 110 50" %s stroke-dasharray="3 16"/>' % sa(a))
    # ---- A6 upgrades
    a = T["a6"]
    d["u-constellation"] = (a, '<circle cx="150" cy="160" r="70" fill="#1f3b56" stroke="%s" stroke-width="7"/><path d="M110 120 Q140 140 120 170 Q150 190 170 150 Q190 130 200 160" %s/>' % (INK, S) +
        '<ellipse cx="150" cy="160" rx="140" ry="60" transform="rotate(-18 150 160)" %s stroke-dasharray="3 16"/>' % sa(a) +
        sat(30, 214, .5, a, -20) + sat(272, 108, .5, a, -20) + sat(150, 40, .5, a, -20))
    d["u-hardnet"] = (a, '<path d="M150 18 L262 58 V150 Q262 236 150 286 Q38 236 38 150 V58 Z" fill="%s" stroke="%s" stroke-width="8" stroke-linejoin="round"/>' % ("#2a1f34", a) +
        '<path d="M150 90 L100 150 L150 210 L200 150 Z M100 150 H200 M150 90 V210" %s/>' % S +
        "".join('<circle cx="%d" cy="%d" r="13" fill="%s" stroke="%s" stroke-width="5"/>' % (x, y, a, INK) for x, y in ((150, 90), (100, 150), (200, 150), (150, 210))))
    d["u-cybertool"] = (a, '<rect x="16" y="40" width="268" height="200" rx="14" fill="#141824" stroke="%s" stroke-width="8"/><path d="M16 80 H284" stroke="%s" stroke-width="6"/>' % (INK, INK) +
        '<circle cx="40" cy="60" r="7" fill="%s"/><circle cx="62" cy="60" r="7" fill="%s"/>' % (a, a) +
        '<path d="M80 120 L46 160 L80 200 M220 120 L254 160 L220 200" %s/>' % S +
        '<path d="M164 96 L118 172 H152 L134 226 L188 144 H152 Z" fill="%s" stroke="%s" stroke-width="5" stroke-linejoin="round"/>' % (a, INK) +
        '<path d="M60 270 H240" %s/>' % S)
    # ---- items
    a = T["item"]
    d["it-resupply"] = (a, '<rect x="30" y="180" width="110" height="90" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/><rect x="160" y="180" width="110" height="90" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/>'
        '<rect x="95" y="96" width="110" height="84" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/><path d="M30 210 H140 M160 210 H270 M95 124 H205" stroke="%s" stroke-width="6"/>' % (INK, INK, INK, INK) +
        missile(52, 56, 180, "#f1be48", 0) + '<path d="M150 18 V40" %s/>' % S)
    d["it-surge"] = (a, jet(70, 26, .8, "#f1be48") + '<path d="M20 120 L60 150 L20 180 M50 100 L100 150 L50 200" %s/>' % sa("#f1be48"))
    d["it-decoy"] = (a, jet(22, 10, .86, "none", dash="16 12") +
        '<text x="150" y="196" fill="#f1be48" font-family="Arial, Helvetica, sans-serif" font-size="110" font-weight="800" text-anchor="middle">?</text>')
    # ---- main effort focus areas (Captain Russell, 13 Dec 2026: drawn icons, not unit pictures), in the JFACC's gold
    a = T["jfacc"]
    d["f-air"] = (a, jet(70, 50, .54, "#3a4766") + jet(150, 120, .54, a) +
        '<circle cx="110" cy="122" r="74" %s stroke-dasharray="4 14"/><path d="M110 30 V62 M110 182 V214 M18 122 H50 M170 122 H202" %s/>' % (sa("#ef4054"), sa("#ef4054")) +
        '<path d="M190 262 L250 202" %s stroke-dasharray="2 16"/>' % sa(a))
    d["f-strike"] = (a, '<path d="M30 262 H270" %s/>' % S +
        '<polygon points="%s" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/>' % (star(150, 226, 62, 26, 8), "#ef4054", INK) +
        '<g transform="translate(150 40) rotate(90)"><path d="M10 -28 Q60 -34 96 -18 Q124 0 96 18 Q60 34 10 28 Z" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/>'
        '<path d="M14 -14 L-22 -40 L-10 -4 Z M14 14 L-22 40 L-10 4 Z" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/></g>' % (a, INK, a, INK) +
        '<path d="M108 60 V112 M192 60 V112" %s stroke-dasharray="2 18"/>' % sa(a))
    d["f-isr"] = (a, '<path d="M20 150 Q150 30 280 150 Q150 270 20 150 Z" fill="#1d2a3f" stroke="%s" stroke-width="8" stroke-linejoin="round"/>' % INK +
        '<circle cx="150" cy="150" r="52" fill="%s" stroke="%s" stroke-width="7"/><circle cx="150" cy="150" r="20" fill="#121621"/>' % (a, INK) +
        '<path d="M60 40 A130 130 0 0 1 240 40 M90 14 A100 100 0 0 1 210 14" %s stroke-dasharray="3 14"/>' % sa(a))
    d["f-logistics"] = (a, '<rect x="24" y="170" width="120" height="100" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/><rect x="156" y="170" width="120" height="100" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/>'
        '<rect x="90" y="76" width="120" height="94" rx="6" fill="#59472c" stroke="%s" stroke-width="7"/><path d="M24 204 H144 M156 204 H276 M90 108 H210" stroke="%s" stroke-width="6"/>' % (INK, INK, INK, INK) +
        '<circle cx="246" cy="64" r="44" fill="%s" stroke="%s" stroke-width="7"/><text x="246" y="84" fill="#121621" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="800" text-anchor="middle">+2</text>' % (a, INK))
    d["f-protect"] = (a, '<path d="M150 18 L262 58 V150 Q262 236 150 286 Q38 236 38 150 V58 Z" fill="#1d2a3f" stroke="%s" stroke-width="8" stroke-linejoin="round"/>' % a +
        '<path d="M98 154 L136 192 L206 112" %s/>' % S +
        missile(-60, 40, 70, "#ef4054", 30) + '<path d="M40 70 L58 86" %s/>' % sa("#ef4054"))
    # the six production buildings use photos since 16 Dec 2026 (Captain Russell; tools/storm-front-art.py)
    # 21 Dec 2026 (deep dive; Captain Russell: draw what has no photo, in the same style): SAM postures, fighter tasks and
    # loadouts, base cards, a damaged aircraft and the Mass production trait
    a = T["a4"]
    LAUNCH = ('<rect x="70" y="196" width="160" height="34" rx="6" fill="#1d2a3f" stroke="%s" stroke-width="7"/>'
              '<circle cx="100" cy="240" r="16" fill="#121621" stroke="%s" stroke-width="7"/><circle cx="200" cy="240" r="16" fill="#121621" stroke="%s" stroke-width="7"/>'
              '<g transform="rotate(-32 130 196)"><rect x="110" y="120" width="120" height="30" rx="5" fill="%s" stroke="%s" stroke-width="7"/><rect x="110" y="150" width="120" height="30" rx="5" fill="%s" stroke="%s" stroke-width="7"/></g>') % (INK, INK, INK, a, INK, a, INK)
    d["sam-sensors"] = (a, LAUNCH + '<path d="M196 96 Q236 66 262 92 M210 62 Q258 22 292 70 M222 30 Q282 -18 316 48" %s/>' % sa(a) + '<circle cx="186" cy="110" r="12" fill="%s"/>' % INK)
    d["sam-stealth"] = (a, LAUNCH + '<path d="M30 200 Q90 104 150 120 Q210 104 270 200" fill="none" stroke="#7bcf6a" stroke-width="9" stroke-linecap="round"/>'
        '<path d="M50 196 L250 120 M50 120 L250 196 M100 108 L100 206 M150 100 L150 210 M200 108 L200 206" stroke="#7bcf6a" stroke-width="4" stroke-opacity=".75"/>'
        '<g transform="translate(226 10)"><path d="M0 40 Q40 4 80 40 Q40 76 0 40 Z" %s/><circle cx="40" cy="40" r="12" fill="%s"/><path d="M6 76 L74 4" stroke="#121621" stroke-width="18" stroke-linecap="round"/><path d="M6 76 L74 4" %s/></g>' % (S, INK, S))
    d["sam-hitrun"] = (a, '<g transform="translate(40 0)">' + LAUNCH + '</g>' + missile(170, 70, 90, a, -60) +
        '<path d="M14 214 H70 M24 184 H76 M34 244 H80" %s/>' % sa(a) + '<path d="M232 270 Q262 250 286 214" %s stroke-dasharray="2 18"/>' % S)
    a = T["a3"]
    d["task-sweep"] = (a, jet(20, 70, .55, a) + jet(150, 120, .55, a) + '<path d="M30 40 Q150 -10 270 40" %s/><path d="M250 22 L272 40 L246 56" %s/>' % (sa(a), sa(a)) +
        '<circle cx="150" cy="150" r="138" fill="none" stroke="%s" stroke-width="5" stroke-dasharray="3 16"/>' % INK)
    d["task-hunt"] = (a, jet(16, 84, .55, a) + '<g transform="translate(180 70)"><rect x="0" y="40" width="100" height="40" rx="18" fill="#1d2a3f" stroke="%s" stroke-width="7"/><path d="M14 40 L50 8 L86 40 M50 80 V110" %s/></g>' % (INK, S) +
        '<circle cx="230" cy="130" r="64" %s/><path d="M230 52 V82 M230 178 V208 M152 130 H182 M278 130 H308" %s/>' % (sa("#ef4054"), sa("#ef4054")))
    d["lo-aa"] = (a, jet(110, 90, .62, a) + missile(18, 60, 110, "#e9edf5", -20) + missile(18, 250, 110, "#e9edf5", 20))
    d["lo-strike"] = (a, jet(60, 10, .62, a) + '<path d="M150 186 V232" %s/>' % S + '<path d="M134 232 h32 l-16 28 z" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/>' % (a, INK) +
        '<path d="M30 286 H270" %s/><path d="M100 286 L150 262 L200 286" fill="#ef4054" stroke="%s" stroke-width="6" stroke-linejoin="round"/>' % (S, INK))
    d["lo-sead"] = (a, jet(10, 10, .48, a) + missile(130, 120, 80, "#e9edf5", 38) +
        '<g transform="translate(196 196)"><path d="M0 70 L40 10 L80 70 Z" fill="#1d2a3f" stroke="%s" stroke-width="7" stroke-linejoin="round"/><path d="M14 0 Q40 -26 66 0" %s/></g>' % (INK, sa("#ef4054")) +
        '<path d="M200 168 L290 260 M290 168 L200 260" stroke="#ef4054" stroke-width="10" stroke-linecap="round" stroke-opacity=".85"/>')
    for sd, tone in (("usa", "#3b82f6"), ("china", "#f97316")):
        RUN = '<rect x="20" y="210" width="260" height="46" rx="6" fill="#1d2a3f" stroke="%s" stroke-width="7"/><path d="M40 233 H80 M110 233 H150 M180 233 H220 M250 233 H262" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % (INK, tone)
        d["base-main-" + sd] = (tone, RUN + '<rect x="40" y="110" width="110" height="78" rx="8" fill="%s" stroke="%s" stroke-width="7"/><path d="M40 136 Q95 92 150 136" %s/>' % (tone, INK, S) +
            '<rect x="182" y="70" width="26" height="118" fill="#1d2a3f" stroke="%s" stroke-width="7"/><rect x="170" y="46" width="50" height="30" rx="5" fill="%s" stroke="%s" stroke-width="7"/>' % (INK, tone, INK) +
            '<path d="M232 188 V96 M232 96 H282 V128 H232" %s/>' % S + '<rect x="234" y="98" width="46" height="28" fill="%s"/>' % tone)
        d["base-op-" + sd] = (tone, RUN + '<path d="M60 188 L100 130 L140 188 Z" fill="%s" stroke="%s" stroke-width="7" stroke-linejoin="round"/>' % (tone, INK) +
            '<path d="M200 188 V110 M200 110 L262 126 L200 142" %s/>' % S + '<circle cx="190" cy="70" r="12" fill="%s"/>' % tone +
            '<path d="M24 290 Q90 270 150 290 Q210 310 276 290" %s stroke-dasharray="2 18"/>' % S)
    d["dmg"] = ("#f59e0b", jet(40, 20, .74, "#1d2a3f", "#f59e0b", 7, "14 10") +
        '<path d="M188 86 Q214 40 196 6 M206 98 Q248 54 236 14" fill="none" stroke="#9aa6bd" stroke-width="9" stroke-linecap="round" stroke-opacity=".8"/>' +
        '<g transform="translate(268 236) rotate(45) scale(.8)"><path d="M0 -30 a22 22 0 1 0 0 0.1 M-8 -50 v26 h16 v-26" fill="none" stroke="#f59e0b" stroke-width="9" stroke-linejoin="round"/><rect x="-9" y="-6" width="18" height="70" rx="8" fill="#f59e0b"/></g>')
    a = "#f97316"
    LINE = '<path d="M10 250 H290" %s/><path d="M10 270 H290" %s stroke-dasharray="14 12"/>' % (S, sa(a))
    d["t-mass"] = (a, LINE + jet(14, 130, .38, a) + jet(110, 130, .38, a) + jet(206, 130, .38, a) +
        '<path d="M40 40 H260 M70 40 V110 M150 40 V110 M230 40 V110" %s/>' % S +
        '<path d="M58 110 h24 M138 110 h24 M218 110 h24" %s/>' % sa(a) +
        '<circle cx="150" cy="40" r="14" fill="%s" stroke="%s" stroke-width="6"/>' % (a, INK))
    return d

def svg(name, tone, body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450" role="img">'
            '<defs><radialGradient id="g" cx="50%%" cy="50%%" r="65%%"><stop offset="0" stop-color="%s" stop-opacity=".34"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>'
            '<pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 H0 V40" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-width="2"/></pattern></defs>'
            '<rect width="800" height="450" fill="#121621"/><rect width="800" height="450" fill="url(#p)"/><rect width="800" height="450" fill="url(#g)"/>'
            '<rect x="0" y="438" width="800" height="12" fill="%s"/>'
            '<g transform="translate(250 75)">%s</g></svg>\n') % (tone, tone, tone, body)

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "storm-front/art"
    # these use Captain Russell's photos since 16 Dec 2026 (tools/storm-front-art.py)
    PHOTO = {"u-sigint", "u-pattern", "u-lraam", "u-pods", "u-boom", "u-lift", "u-farp", "u-agile", "u-rrr", "u-erint",
             "u-constellation", "u-hardnet", "u-cybertool", "it-resupply", "it-surge", "it-decoy",
             "u-sensor", "u-mags", "f-air", "f-strike", "f-isr", "f-logistics", "f-protect",  # photos since 18 Dec 2026
             "sam-sensors", "sam-stealth", "sam-hitrun", "lo-aa", "lo-strike", "lo-sead", "task-sweep", "task-hunt",
             "base-main-usa", "base-main-china", "t-mass"}  # 3D renders since 23 Dec 2026
    for name, (tone, body) in icons().items():
        if name in PHOTO: continue
        with open(os.path.join(out, name + ".svg"), "w") as f:
            f.write(svg(name, tone, body))
    print("wrote", len(icons()), "icons to", out)
