"""HE HAD TO HOLD IN A SNEEZE IN THE QUIETEST LIBRARY EVER -- Awkward Cartoon Universe. No dialogue, SFX only.

Free Pizza pacing: ~1.4 s shots, push-ins, numbered trick cards, win -> twist -> payback -> crying zoom.
The last frame (Gus reading under the SILENCE sign, a dust bunny drifting toward his nose) equals frame 0.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, shape, stroke_path, ellipse_pts, rect_pts, text, noodle)
import cast as C
import lib as L
from fx import (BOUNDS, cam, pop_text, chapter, radial_burst, confetti, whip, finishing, stars_ring, white_flash,
                thought_bubble, per, TAU)

DURATION = 45.0
B = (0, 0, L.RW, L.RH)
GX, GY, GS = L.GUS
HCX, HCY = GX, GY - 840 * GS            # Gus's head centre at the table
LX, LY, LS = L.LIB
F0_CAM = (945, 1440, 0.95)
LIBK = dict(jacket=hexc("5a7d4f"), jacket_dk=hexc("44633c"), tag="QUIET")
P0 = (800, 1160)                        # the dust bunny at frame 0
RED_FACE = (0.98, 0.5, 0.45)


def head_pt(dx, dy, cx=HCX, cy=HCY, s=GS):
    return cx + dx * s, cy + dy * s


NOSE = head_pt(74, 70)


def bunny_idle(T):
    return P0[0] + math.sin(per(T, 9)) * 18, P0[1] + math.sin(per(T, 13)) * 10


def reader(**kw):
    p = dict(face=0.25, look=(0.15, 0.85), lid=0.45, brow=0.0, mouth="flat", la=(-190, -330), ra=(190, -330))
    p.update(kw)
    return p


def librarian(**kw):
    p = dict(LIBK, look=(-0.8, 0.2), lid=0.6, glare=0.5, mouth="flat", la=(-170, -330), ra=(170, -330))
    p.update(kw)
    return p


def scene(ctx, T, gus=None, lib=None, books=True, book_u=None, blast_c=(HCX, HCY), sign_fall=0.0, level=0.0,
          boom=0.0, gus_xy=None, standing=None, book_open=1.0, before=None, after=None, table=True, desk=True):
    BOUNDS[0] = B
    L.blit(ctx, L.library(books and book_u is None))
    L.sign(ctx, sign_fall, T)
    L.meter(ctx, level, boom, T)
    if lib is not None:
        C.boss(ctx, LX, LY, LS, **lib)
    if desk:
        L.lib_desk(ctx, T)
    if gus is not None and standing is None:
        gx, gy, gs = gus_xy or L.GUS
        C.gus(ctx, gx, gy, gs, **dict(dict(legs=False), **gus))
    if table:
        L.table(ctx, book_open, T=T)
    if before:
        before(ctx)
    if standing is not None:
        kw, xy = standing
        C.gus(ctx, *xy, **kw)
    if book_u is not None:
        L.flying_books(ctx, book_u, *blast_c)
    if after:
        after(ctx)


def finger_under_nose(ctx, amt=1.0):
    """His right index finger pressed flat under his nose (the classic trick)."""
    if amt <= 0:
        return
    x, y = head_pt(150, 98)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(GS, GS)
    C.hand(ctx, (0, 0), "point", 501, toward=(100, 0))
    ctx.restore()


def stand_finger(ctx, x, feet_y, s=0.85):
    """Finger under the nose while standing, facing left (right hand crosses over)."""
    ctx.save()
    ctx.translate(x - 20 * s, feet_y - 740 * s)
    ctx.scale(s, s)
    C.hand(ctx, (0, 0), "point", 530, toward=(100, 0))
    ctx.restore()


def pinch(ctx, cx=None, cy=None):
    x, y = NOSE if cx is None else (cx, cy)
    for sx, sd in ((-1, 510), (1, 511)):
        C.hand(ctx, (x + sx * 26 - 10, y - 10), "mitt", sd)


# ------------------------------------------------------------------ A-C: the hook
def shot_A(ctx, t):          # 0.0-2.0  SILENCE. the librarian glares. a dust bunny drifts toward his nose.
    T = t
    cx, cy, z = F0_CAM
    cam(ctx, cx, cy, k(t, 0, 2.0, z, z + 0.04))
    u = ease_in(prog(T, 0.0, 2.0)) * 0.6
    bx, by = bunny_idle(T)
    x, y = lerp(bx, NOSE[0] + 20, u), lerp(by, NOSE[1] - 60, u)
    scene(ctx, T, gus=reader(), lib=librarian(),
          after=lambda c: L.dust_bunny(c, x, y, 1.3, T))


def shot_B(ctx, t):          # 2.0-3.2  CU: it lands on the tip of his nose. twitch.
    T = 2.0 + t
    cam(ctx, NOSE[0] - 10, NOSE[1] - 40, k(t, 0, 1.2, 2.3, 2.6))
    land = ease_out(prog(T, 2.0, 2.5))
    x = lerp(NOSE[0] + 120, NOSE[0] + 18, land)
    y = lerp(NOSE[1] - 220, NOSE[1] - 50, land)
    tw = (T > 2.6) * math.sin(T * 60) * 0.02
    scene(ctx, T, gus=reader(look=(0.6, 0.6), lid=0.1, eyes=1.1, mouth="O", open_=0.4, head_tilt=tw), lib=librarian(),
          after=lambda c: L.dust_bunny(c, x, y, 1.1, T))


def shot_C(ctx, t):          # 3.2-4.4  "AH..."
    T = 3.2 + t
    cam(ctx, HCX + 20, HCY + 10, k(t, 0, 1.2, 1.6, 1.95), shake=4 if T > 3.9 else 0)
    ah = prog(T, 3.3, 4.3)
    scene(ctx, T, gus=reader(look=(0, -0.6), lid=0.55 + 0.3 * ah, eyes=1.0, brow=0.4, mouth="O", open_=0.6 + 0.4 * ah,
                             head_tilt=-0.08 * ah, blush=ah), lib=librarian())
    pop_text(ctx, "AH...", W / 2 - 150, 400, 100, T - 3.4, color=(1, 1, 1), dur=1.1, outline=12)
    pop_text(ctx, "AH...!", W / 2 + 150, 560, 130, T - 3.95, color=(1, 1, 1), dur=0.5, outline=14)


# ------------------------------------------------------------------ D: TRICK #1 -- finger under the nose
def shot_D1(ctx, t):         # 4.4-6.0  finger under the nose ... it works. phew.
    T = 4.4 + t
    cam(ctx, HCX + 60, HCY + 30, k(t, 0, 1.6, 1.5, 1.65))
    ok = T > 5.2
    scene(ctx, T, gus=reader(look=(0, -0.2) if not ok else (0.3, 0.0), lid=0.75 if not ok else 0.35,
                             brow=0.4 if not ok else -0.1, mouth="O" if not ok else "smile", open_=0.6,
                             head_tilt=-0.06 if not ok else 0.0, ra=(150, -742), hr="none", sparkle=1 if ok else 0),
          lib=librarian(), after=lambda c: finger_under_nose(c))
    if ok:
        pop_text(ctx, "phew.", W / 2 + 180, 1500, 100, T - 5.25, color=(1, 1, 1), dur=0.7, outline=12)
    chapter(ctx, "TRICK #1", t)


def shot_D2(ctx, t):         # 6.0-7.4  he shuts the dusty book. POOF. "AH... AH..."
    T = 6.0 + t
    cam(ctx, HCX + 20, HCY + 160, k(t, 0, 1.4, 1.25, 1.4), shake=5 if T > 6.35 else 0)
    shut = ease_in(prog(T, 6.1, 6.3))
    poof = ease_out(prog(T, 6.3, 6.8))
    hit = T > 6.5
    kw = reader(look=(0.1, 0.8) if not hit else (0, -0.6), lid=0.3 if not hit else 0.75, mouth="smile" if not hit else "O",
                brow=-0.1 if not hit else 0.5, open_=0.8, blush=1.0 if hit else 0.0, head_tilt=-0.08 if hit else 0.0,
                la=(-120, -330), ra=(120, -330))

    def after(c):
        if poof > 0:
            L.dust_cloud(c, GX, L.TABLE_Y - 120 - poof * 200, 1.4 * poof, T, seed=1, a=0.85 * (1 - 0.5 * poof))
    scene(ctx, T, gus=kw, lib=librarian(), book_open=1 - shut, after=after)
    if T > 6.3:
        pop_text(ctx, "POOF", W / 2 - 200, 1400, 110, T - 6.3, color=(0.9, 0.88, 0.8), dur=0.5, outline=12)
    pop_text(ctx, "AH... AH...", W / 2 + 60, 360, 100, T - 6.75, color=(1, 1, 1), dur=0.65, outline=12)


def shot_D3(ctx, t):         # 7.4-8.6  the librarian: "SHHHHHH!!" ... (the needle jumps -- from HER)
    T = 7.4 + t
    tilt = ease_io(prog(T, 8.05, 8.35))
    cam(ctx, lerp(LX - 40, L.METER[0] - 100, tilt), lerp(LY - 840 * LS + 60, L.METER[1] + 80, tilt),
        lerp(1.55, 1.7, tilt))
    shh = T > 7.65
    lv = 0.0 if T < 7.7 else (0.62 + 0.06 * math.sin(T * 40))
    lib = librarian(look=(-0.9, 0.0), lid=0.45, glare=1.0, mouth="O" if shh else "flat",
                    ra=(40, -700) if shh else (170, -330), hr="point")
    scene(ctx, T, gus=reader(), lib=lib, level=lv)
    if shh:
        pop_text(ctx, "SHHHHHHH!!", W / 2, 330, 120, T - 7.67, color=hexc("ff5a4a"), dur=0.75)


def shot_D4(ctx, t):         # 8.6-9.8  holding it. eyes bulging. red.
    T = 8.6 + t
    cam(ctx, HCX + 20, HCY + 10, k(t, 0, 1.2, 1.7, 1.85), shake=6)
    scene(ctx, T, gus=reader(look=(0, 0), lid=0.0, eyes=1.3, brow=0.6, mouth="teeth", pale=0.7, pale_col=RED_FACE,
                             sweat=1.0, head_tilt=math.sin(T * 30) * 0.02), lib=librarian())


# ------------------------------------------------------------------ E: TRICK #2 -- pinch it shut
def shot_E1(ctx, t):         # 9.8-11.4  TRICK #2: pinch the nose. clamp the mouth. cheeks puff.
    T = 9.8 + t
    cam(ctx, HCX + 30, HCY + 20, k(t, 0, 1.6, 1.45, 1.65))
    puff = ease_back(prog(T, 10.3, 10.6))
    scene(ctx, T, gus=reader(look=(0, 0), lid=0.2, eyes=1.1, brow=0.3, mouth="flat", mw=0.4, cheeks=puff,
                             pale=0.4 * puff, pale_col=RED_FACE, la=(-120, -720), ra=(120, -720), hl="none", hr="none"),
          lib=librarian(), after=lambda c: pinch(c))
    chapter(ctx, "TRICK #2", t)


def shot_E2(ctx, t):         # 11.4-12.8  the pressure builds. steam. hair rising.
    T = 11.4 + t
    p = prog(T, 11.4, 12.8)
    cam(ctx, HCX + 30, HCY - 40, k(t, 0, 1.4, 1.6, 1.9), shake=4 + 10 * p)
    scene(ctx, T, gus=reader(look=(0, 0), lid=0.0, eyes=1.1 + 0.3 * p, brow=0.6, mouth="flat", mw=0.4,
                             cheeks=1.0 + 0.4 * math.sin(T * 30) * p, pale=0.4 + 0.6 * p, pale_col=RED_FACE,
                             ear_steam=p, hair_up=p, la=(-120, -720), ra=(120, -720), hl="none", hr="none"),
          lib=librarian(), after=lambda c: pinch(c))
    pop_text(ctx, "MMMMMM", W / 2, 360, 110, T - 11.7, color=(1, 1, 1), dur=1.0, outline=12)


def shot_E3(ctx, t):         # 12.8-14.2  ...pft. a tiny sneeze escapes OUT OF HIS EARS. the needle flicks.
    T = 12.8 + t
    cam(ctx, 950, 1250, k(t, 0, 1.4, 0.92, 0.98))
    pft = T > 13.2
    lv = 0.0 if not pft else (0.7 * (1 - prog(T, 13.25, 14.0)) + 0.06 * math.sin(T * 50) * (T < 13.6))
    kw = reader(look=(0, 0), lid=0.0 if not pft else 0.2, eyes=1.3 if not pft else 1.0, brow=0.6, mouth="flat", mw=0.4,
                cheeks=1.2 if not pft else 0.0, pale=1.0 if not pft else 0.3, pale_col=RED_FACE, hair_up=1.0 if not pft else 0.4,
                la=(-120, -720), ra=(120, -720), hl="none", hr="none")

    def after(c):
        pinch(c)
        if pft:
            u = prog(T, 13.2, 13.7)
            for sx in (-1, 1):
                ex, ey = head_pt(sx * 180, 10)
                L.dust_cloud(c, ex + sx * u * 90, ey, 0.5 * u + 0.1, T, seed=3 + sx, a=0.8 * (1 - u),
                             col=(1, 1, 1))
    scene(ctx, T, gus=kw, lib=librarian(look=(-0.3, -0.4), lid=0.3), level=lv, after=after)
    if pft:
        pop_text(ctx, "pft", 380, 980, 80, T - 13.22, color=(1, 1, 1), dur=0.6, outline=10)


def shot_E4(ctx, t):         # 14.2-15.6  her head swivels. the glare.
    T = 14.2 + t
    cam(ctx, LX - 60, LY - 840 * LS + 40, k(t, 0, 1.4, 1.5, 1.75))
    turn = ease_back(prog(T, 14.3, 14.6))
    lib = librarian(head_turn=lerp(0.8, -0.6, turn), look=(lerp(0.8, -0.9, turn), 0.1), lid=lerp(0.2, 0.55, turn),
                    glare=lerp(0.0, 1.0, turn), mouth="flat")
    scene(ctx, T, gus=reader(), lib=lib)
    if T > 14.6:
        pop_text(ctx, "...", W / 2 - 260, 500, 140, T - 14.65, color=(1, 1, 1), dur=0.9, outline=14)


def shot_E5(ctx, t):         # 15.6-17.2  *whistles innocently* ... the urge is back.
    T = 15.6 + t
    cam(ctx, HCX + 40, HCY + 40, k(t, 0, 1.6, 1.35, 1.5))
    back = T > 16.5
    kw = reader(look=(0.4, -0.9) if not back else (0, -0.5), lid=0.3 if not back else 0.7, brow=-0.2 if not back else 0.5,
                mouth="O", open_=0.35 if not back else 0.8, mw=0.6 if not back else 1.0,
                blush=0.0 if not back else 0.8, head_tilt=-0.06 if back else 0.0)
    scene(ctx, T, gus=kw, lib=librarian(glare=1.0, lid=0.55))
    if not back:
        for j in range(2):
            ph = (T * 1.4 + j / 2) % 1
            text(ctx, "~", W / 2 + 230 + ph * 120, 900 - ph * 200, 90, (1, 1, 1, 1 - ph), outline=8, seed=j)
        pop_text(ctx, "*whistles*", W / 2 + 120, 400, 80, T - 15.7, color=(1, 1, 1), dur=0.75, outline=10)
    else:
        pop_text(ctx, "AH...", W / 2 - 120, 420, 110, T - 16.55, color=(1, 1, 1), dur=0.6, outline=12)


# ------------------------------------------------------------------ F: THE MASTER PLAN
def shot_F1(ctx, t):         # 17.2-18.8  THE MASTER PLAN: sneeze OUTSIDE.
    T = 17.2 + t
    cam(ctx, HCX + 60, HCY + 260, k(t, 0, 1.6, 1.0, 1.06))
    scene(ctx, T, gus=reader(look=(-0.6, -0.9), lid=0.4, brow=-0.3, mouth="smirk", ra=(150, -742), hr="none"),
          lib=librarian(), after=lambda c: finger_under_nose(c))
    pop = ease_back(clamp((T - 17.35) / 0.25))
    if pop > 0.01:
        bx, by = 540, 760
        ctx.save()
        ctx.identity_matrix()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        thought_bubble(ctx, bx, by, 780, 520, 1.0, tail=(60, 600))
        # mini map: table -> dotted path -> EXIT -> sun
        shape(ctx, rect_pts(bx + 150, by + 40, 150, 60, 8), L.WOOD_LT, lw=4, amp=0.3, seed=520, smooth=False)
        ctx.arc(bx + 225, by + 20, 22, 0, TAU)
        ctx.set_source_rgb(*C.SKIN)
        ctx.fill()
        pts = [(bx + 150, by + 60), (bx + 20, by + 120), (bx - 120, by + 60), (bx - 190, by - 20)]
        ctx.set_dash([14, 12])
        stroke_path(ctx, pts, 8, INK, amp=0.0, seed=521)
        ctx.set_dash([])
        shape(ctx, rect_pts(bx - 300, by - 120, 120, 200, 6), hexc("9a6a42"), lw=4, amp=0.3, seed=522, smooth=False)
        shape(ctx, rect_pts(bx - 300, by - 165, 120, 40, 6), L.GREEN, lw=4, amp=0.3, seed=523, smooth=False)
        text(ctx, "EXIT", bx - 240, by - 145, 30, (1, 1, 1), outline=0, rot=0, seed=524)
        text(ctx, "ACHOO", bx - 60, by - 150, 54, L.RED, outline=6, rot=-0.1, seed=525)
        for j in range(6):
            a = j / 6 * TAU + T * 2
            ctx.move_to(bx + 260 + math.cos(a) * 40, by - 140 + math.sin(a) * 40)
            ctx.line_to(bx + 260 + math.cos(a) * 64, by - 140 + math.sin(a) * 64)
        ctx.set_source_rgb(*hexc("f0b020"))
        ctx.set_line_width(7)
        ctx.stroke()
        ctx.arc(bx + 260, by - 140, 30, 0, TAU)
        ctx.set_source_rgb(*hexc("ffd84a"))
        ctx.fill()
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.6)


def tiptoe_kw(ph, **kw):
    p = dict(face=-0.4, look=(-0.6, 0.0), lid=0.1, eyes=1.1, brow=0.3, mouth="flat", mw=0.4, cheeks=1.0,
             pale=0.4, pale_col=RED_FACE, la=(-210, -520 + 60 * ph), ra=(-20, -740), hr="none",
             lf=(-70 + 50 * ph, -40 * max(0, ph)), rf=(70 - 50 * ph, -40 * max(0, -ph)), lean=-0.05)
    p.update(kw)
    return p


def shot_F2(ctx, t):         # 18.8-20.2  tiptoe ... SQUEAK. freeze. statue.
    T = 18.8 + t
    cam(ctx, 900, 1700, k(t, 0, 1.4, 0.8, 0.84))
    sq = T > 19.6
    x = lerp(800, 600, prog(T, 18.85, 19.6))
    ph = math.sin(T * 14) if not sq else 0.0
    kw = tiptoe_kw(ph) if not sq else tiptoe_kw(0, lid=0.0, eyes=1.3, look=(0.9, 0.0), face=0.4,
                                                la=(-300, -700), lf=(-80, -90), rf=(70, 0))
    lib = librarian(look=(-0.9, 0.2) if sq else (-0.3, 0.6), glare=1.0 if sq else 0.3, lid=0.4 if sq else 0.7,
                    head_turn=-0.6 if sq else 0.0)

    scene(ctx, T, gus=None, lib=lib, standing=(kw, (x, 2250, 0.85)), after=lambda c: stand_finger(c, x, 2250))
    if sq:
        pop_text(ctx, "SQUEAK", W / 2 - 120, 1650, 100, T - 19.62, color=(1, 1, 1), dur=0.55, outline=12)
        pop_text(ctx, "!", W / 2 + 330, 560, 160, T - 19.75, color=hexc("ff5a4a"), dur=0.4)


def shot_F3(ctx, t):         # 20.2-21.4  slow-motion leap over the book cart
    T = 20.2 + t
    cam(ctx, 470, 1820, k(t, 0, 1.2, 1.0, 1.06))
    u = ease_io(prog(T, 20.3, 21.2))
    x = lerp(640, 230, u)
    y = 2250 - math.sin(u * math.pi) * 420
    kw = tiptoe_kw(0, la=(-320, -640), lf=(-160, -120), rf=(150, 40), lean=-0.25 * math.sin(u * math.pi),
                   look=(-0.9, 0.3), eyes=1.2)

    def before(c):
        L.cart(c)
    scene(ctx, T, lib=None, standing=(kw, (x, y, 0.85)), before=before, after=lambda c: stand_finger(c, x, y))
    for j in range(6):     # speed lines (slow-mo)
        yy = 500 + j * 160
        ctx.save()
        ctx.identity_matrix()
        stroke_path(ctx, [(W - 80, yy), (W - 360 - (j % 3) * 60, yy)], 6, (1, 1, 1, 0.5), amp=0.0, seed=540 + j)
        ctx.restore()
    pop_text(ctx, "s l o w - m o", W / 2, 330, 80, T - 20.35, color=(1, 1, 1), dur=1.0, outline=10, rot=0)


def shot_F4(ctx, t):         # 21.4-22.6  through the EXIT ... into the sunshine
    T = 21.4 + t
    out = T > 22.0
    if not out:
        cam(ctx, 300, 1700, k(t, 0, 0.6, 1.1, 1.3))
        x = lerp(420, 190, prog(T, 21.4, 21.95))
        dx, dy, dw, dh = L.DOOR

        def before(c):
            c.rectangle(dx, dy, dw, dh)
            c.set_source_rgb(1, 0.98, 0.85)
            c.fill()
            R = cairo.RadialGradient(dx + dw / 2, dy + dh / 2, 50, dx + dw / 2, dy + dh / 2, 700)
            R.add_color_stop_rgba(0, 1, 0.97, 0.8, 0.8)
            R.add_color_stop_rgba(1, 1, 0.97, 0.8, 0)
            c.set_source(R)
            c.paint()
        scene(ctx, T, lib=None, standing=(tiptoe_kw(math.sin(T * 18), face=-0.6), (x, 2250, 0.85)), before=before,
              after=lambda c: stand_finger(c, x, 2250))
        white_flash(ctx, prog(T, 21.8, 22.0), (1, 0.98, 0.85))
    else:
        BOUNDS[0] = B
        cam(ctx, 720, 1760, k(t, 0.6, 1.2, 0.95, 1.0))
        L.blit(ctx, L.outside())
        x = lerp(500, 720, ease_out(prog(T, 22.0, 22.4)))
        C.gus(ctx, x, 2250, 0.85, **tiptoe_kw(0, face=0.2, look=(0.3, -0.5), lid=0.3, la=(-230, -640), ra=(220, -420),
                                             hr="mitt"))
        white_flash(ctx, 1 - prog(T, 22.0, 22.25), (1, 0.98, 0.85))


def outside_gus(T, **kw):
    p = dict(face=0.2, look=(0.0, -0.7), lid=0.6, brow=0.4, mouth="O", open_=0.8, la=(-200, -420), ra=(200, -420),
             blush=0.8, head_tilt=-0.06)
    p.update(kw)
    return p


def shot_F5(ctx, t):         # 22.6-24.2  outside: AH... AH... ... nothing. a bird lands on him.
    T = 22.6 + t
    BOUNDS[0] = B
    cam(ctx, 720, 1620, k(t, 0, 1.6, 1.05, 1.2))
    L.blit(ctx, L.outside())
    gone = T > 23.4
    kw = outside_gus(T) if not gone else outside_gus(T, look=(0.0, 0.0), lid=0.3, brow=0.0, mouth="flat", blush=0.0,
                                                    head_tilt=0.0)
    C.gus(ctx, 720, 2250, 0.85, **kw)
    land = ease_out(prog(T, 23.6, 23.95))
    bx = lerp(1200, 700, land)
    by = lerp(900, 2250 - 1050 * 0.85, land)
    L.bird(ctx, bx, by, 1.2, T, flap=land < 1, flip=True)
    if not gone:
        pop_text(ctx, "AH...", W / 2 - 150, 420, 100, T - 22.7, color=(1, 1, 1), dur=0.5, outline=12)
        pop_text(ctx, "AH...", W / 2 + 140, 560, 110, T - 23.0, color=(1, 1, 1), dur=0.4, outline=12)
    else:
        pop_text(ctx, "...?", W / 2 + 150, 520, 130, T - 23.45, color=(1, 1, 1), dur=0.75, outline=14)


def shot_F6(ctx, t):         # 24.2-26.0  back inside. sneeze: gone. thumbs up. VICTORY.
    T = 24.2 + t
    cam(ctx, 820, 1560, k(t, 0, 1.8, 1.0, 1.1))
    scene(ctx, T, gus=reader(look=(0.6, -0.3), lid=0.3, brow=-0.2, mouth="grin", sparkle=1, ra=(230, -600),
                             hr="thumb"), lib=librarian(glare=0.2, lid=0.7))
    if T > 24.5:
        pop_text(ctx, "SNEEZE: GONE.", W / 2, 330, 110, T - 24.5, color=hexc("ffd23f"), dur=1.3)


# ------------------------------------------------------------------ G: the twist
def shot_G1(ctx, t):         # 26.0-27.4  he opens the book again ... one more dust bunny floats up
    T = 26.0 + t
    cam(ctx, HCX + 40, HCY + 160, k(t, 0, 1.4, 1.3, 1.6))
    op = ease_out(prog(T, 26.1, 26.4))
    u = ease_io(prog(T, 26.45, 27.35))
    x, y = lerp(GX, NOSE[0] + 20, u), lerp(L.TABLE_Y - 100, NOSE[1] - 55, u)
    kw = reader(look=(0.1, 0.8) if u < 0.4 else (0.5, 0.7), lid=0.3 if u < 0.6 else 0.0, mouth="smile" if u < 0.6 else "O",
                eyes=1.0 if u < 0.6 else 1.15, open_=0.4)
    scene(ctx, T, gus=kw, lib=librarian(), book_open=op, after=lambda c: L.dust_bunny(c, x, y, 1.1, T))


def shot_G2(ctx, t):         # 27.4-28.8  "AH-" ... the librarian sees it. NOOOO (slow-mo dive)
    T = 27.4 + t
    cam(ctx, 980, 1600, k(t, 0, 1.4, 0.86, 0.92))
    ah = prog(T, 27.45, 28.7)
    dive = ease_io(prog(T, 27.9, 28.8))
    kw = reader(look=(0, -0.6), lid=0.5 + 0.5 * ah, brow=0.5, mouth="O", open_=0.6 + 0.4 * ah, blush=ah,
                head_tilt=-0.1 * ah)
    lib = librarian(look=(-0.9, 0.0), lid=0.0, glare=0.0, mouth="O", roar=0.6 * dive, la=(-330, -760), ra=(-150, -820),
                    hl="spread", hr="spread", lean=-0.5 * dive)
    scene(ctx, T, gus=kw, lib=lib, after=lambda c: L.dust_bunny(c, NOSE[0] + 20, NOSE[1] - 55, 1.1, T))
    pop_text(ctx, "AH...", W / 2 - 230, 520, 110, T - 27.5, color=(1, 1, 1), dur=0.6, outline=12)
    pop_text(ctx, "AHH...", W / 2 - 180, 700, 130, T - 28.0, color=(1, 1, 1), dur=0.8, outline=14)
    if T > 27.95:
        pop_text(ctx, "NOOOO", W / 2 + 230, 360, 110, T - 27.95, color=hexc("ff5a4a"), dur=0.85, rot=0.06)


def shot_G3(ctx, t):         # 28.8-30.4  ACHOOOOO!!! every book blasts off the shelves. the meter explodes.
    T = 28.8 + t
    bu = ease_out(prog(T, 28.85, 30.2))
    cam(ctx, 900, 1520, k(t, 0, 1.6, 0.8, 0.78), shake=26 * (1 - prog(T, 28.85, 30.0)))
    kw = reader(look=(0, 0), lid=1.0, brow=0.5, mouth="scream", hair_up=1.0, head_tilt=0.08, pale=0.0,
                la=(-260, -500), ra=(260, -500), hl="spread", hr="spread")
    lib = librarian(look=(-0.4, 0.0), lid=0.0, glare=0.0, mouth="O", hive_blow=ease_out(prog(T, 28.85, 29.2)),
                    la=(-330, -700), ra=(-200, -760), hl="spread", hr="spread", lean=0.15)
    lv = 1.08 if T < 29.05 else 1.0
    boom = 1.0 if T > 29.05 else 0.3
    scene(ctx, T, gus=kw, lib=lib, book_u=bu, sign_fall=ease_in(prog(T, 29.0, 29.7)), level=lv, boom=boom)
    sx = W / 2 + (NOSE[0] - 900) * 0.8
    sy = H / 2 + (NOSE[1] - 1520) * 0.8
    L.shockwave(ctx, sx, sy, prog(T, 28.85, 29.6))
    white_flash(ctx, 0.9 * (1 - prog(T, 28.85, 29.05)))
    pop_text(ctx, "ACHOOOOO!!!", W / 2, 360, 150, T - 28.88, color=hexc("ffd23f"), dur=1.3, rot=-0.06)
    if T > 29.05:
        pop_text(ctx, "BOOM", W / 2 + 290, 820, 100, T - 29.05, color=hexc("ff5a4a"), dur=0.6)


def shot_G4(ctx, t):         # 30.4-31.8  aftermath. books everywhere. her hair. "...bless me?"
    T = 30.4 + t
    cam(ctx, 950, 1650, k(t, 0, 1.4, 0.86, 0.9))
    kw = reader(look=(0.9, 0.0), lid=0.3, brow=0.5, mouth="smile", blush=1.0, hair_up=0.8, la=(-190, -330),
                ra=(230, -560), hr="mitt")
    lib = librarian(look=(-0.9, 0.0), lid=0.55, glare=1.0, mouth="flat", hive_blow=1.0)

    def after(c):
        for j in range(6):    # pages floating down
            ph = (T * 0.4 + j / 6) % 1
            px = 300 + j * 210 + math.sin(T * 3 + j) * 60
            py = 700 + ph * 1400
            c.save()
            c.translate(px, py)
            c.rotate(math.sin(T * 4 + j) * 0.6)
            shape(c, rect_pts(-40, -50, 80, 100, 2), hexc("f4ead0"), lw=3, amp=0.3, seed=560 + j, smooth=False)
            c.restore()
    scene(ctx, T, gus=kw, lib=lib, book_u=1.0, sign_fall=1.0, boom=1.0, after=after)
    pop_text(ctx, "...bless me?", W / 2 - 120, 1060, 80, T - 30.7, color=(1, 1, 1), dur=1.0, outline=10)


def shot_G5(ctx, t):         # 31.8-33.4  ...her nose twitches. all that dust. "AH... AAH..."
    T = 31.8 + t
    ah = prog(T, 32.1, 33.35)
    cam(ctx, lerp(LX - 40, 1100, ah * 0.3), LY - 840 * LS + 20, k(t, 0, 1.6, 1.5, 1.25), shake=6 * ah)
    lib = librarian(look=(0, -0.7), lid=0.5 + 0.4 * ah, glare=0.0, brow=0.5, mouth="O", roar=0.3 * ah, hive_blow=1.0,
                    la=(-200, -420), ra=(170, -330))
    kw = reader(look=(0.9, 0.0), lid=0.0, eyes=1.25, brow=0.7, mouth="O", hair_up=0.8, la=(-170, -800),
                ra=(170, -800), hl="mitt", hr="mitt")
    scene(ctx, T, gus=kw, lib=lib, book_u=1.0, sign_fall=1.0, boom=1.0,
          after=lambda c: L.dust_cloud(c, LX, LY - 840 * LS + 160, 1.0, T, seed=7, a=0.35))
    pop_text(ctx, "AH...", W / 2 + 200, 400, 110, T - 32.1, color=(1, 1, 1), dur=0.7, outline=12)
    pop_text(ctx, "AAAAH...", W / 2 + 100, 600, 140, T - 32.75, color=(1, 1, 1), dur=0.65, outline=14)


# ------------------------------------------------------------------ H: her sneeze fixes everything. then the fine.
def shot_H1(ctx, t):         # 33.4-34.8  HER sneeze: ACHOOOOOO!!!! everything flies BACK into place
    T = 33.4 + t
    bu = 1 - ease_io(prog(T, 33.5, 34.5))
    cam(ctx, 900, 1520, k(t, 0, 1.4, 0.78, 0.82), shake=30 * (1 - prog(T, 33.45, 34.4)))
    lib = librarian(look=(0, 0), lid=1.0, glare=0.0, mouth="O", roar=1.0, hive_blow=lerp(1.0, -0.6, prog(T, 33.45, 33.8)),
                    la=(-260, -500), ra=(260, -500), lean=-0.1)
    kw = reader(look=(0, 0), lid=0.0, eyes=1.3, brow=0.7, mouth="scream", hair_up=1.0, lean=0.12,
                la=(-300, -700), ra=(300, -700), hl="spread", hr="spread")
    fixed = T > 34.45
    scene(ctx, T, gus=kw, lib=lib, book_u=bu if not fixed else None, blast_c=(LX, LY - 840 * LS),
          sign_fall=1 - ease_out(prog(T, 33.6, 34.3)), level=0.0, boom=0.0 if fixed else 1.0)
    sx = W / 2 + (LX - 40 - 900) * 0.8
    sy = H / 2 + (LY - 840 * LS + 60 - 1520) * 0.8
    L.shockwave(ctx, sx, sy, prog(T, 33.45, 34.2))
    white_flash(ctx, 0.9 * (1 - prog(T, 33.45, 33.65)))
    pop_text(ctx, "ACHOOOOOOOO!!!!", W / 2, 360, 140, T - 33.48, color=hexc("ff5a4a"), dur=1.2, rot=0.05)


def shot_H2(ctx, t):         # 34.8-36.4  she pats her hair back. "shhh." -- and slaps a FINE on his forehead.
    T = 34.8 + t
    cam(ctx, 980, 1500, k(t, 0, 1.6, 1.05, 1.15))
    pat = ease_out(prog(T, 34.9, 35.3))
    slap = T > 35.85
    lib = librarian(look=(-0.9, 0.2), lid=0.55, glare=0.8, mouth="flat", hive_blow=lerp(-0.6, 0.0, pat),
                    ra=(40, -700) if 35.35 < T < 35.8 else ((60, -1050) if T < 35.3 else (-420, -560)),
                    hr="point" if 35.35 < T < 35.8 else "mitt")
    kw = reader(look=(0.9, 0.1) if not slap else (0, -0.9), lid=0.2, eyes=1.15, brow=0.6, mouth="flat", hair_up=1.0)

    def after(c):
        if slap:
            fx, fy = head_pt(0, -95)
            L.fine_ticket(c, fx, fy, 0.75, rot=-0.08)
    scene(ctx, T, gus=kw, lib=lib, after=after)
    if 35.35 < T < 35.85:
        pop_text(ctx, "shhh.", W / 2 + 200, 520, 100, T - 35.37, color=(1, 1, 1), dur=0.45, outline=12)
    if slap:
        pop_text(ctx, "SLAP", W / 2 - 160, 560, 120, T - 35.87, color=hexc("ff5a4a"), dur=0.45)


def shot_H3(ctx, t):         # 36.4-38.0  CU: NOISE FINE $500. stuck to his forehead.
    T = 36.4 + t
    cam(ctx, HCX, HCY - 40, k(t, 0, 1.6, 1.9, 2.1))
    kw = reader(look=(0, -0.95), lid=0.35, eyes=1.0, brow=0.6, mouth="wobble", hair_up=1.0)
    scene(ctx, T, gus=kw, lib=librarian(),
          after=lambda c: L.fine_ticket(c, *head_pt(0, -95), 0.75, rot=-0.08))


def shot_H4(ctx, t):         # 38.0-39.6  crying zoom
    T = 38.0 + t
    cam(ctx, HCX, HCY - 20, k(t, 0, 1.6, 2.0, 2.7, ease_in))
    kw = reader(look=(0, -0.2), lid=0.55, brow=0.7, mouth="wobble", hair_up=1.0)

    def after(c):
        L.fine_ticket(c, *head_pt(0, -95), 0.75, rot=-0.08)
        for i, sx in enumerate((-56, 52)):
            for j in range(6):
                ph = (T * 2.2 + j / 6) % 1
                tx, ty = head_pt(sx + 8 + (-1 if i == 0 else 1) * 20 * ph, -10 + ph * 200)
                shape(c, [(tx, ty - 14), (tx + 9, ty), (tx, ty + 8), (tx - 9, ty)], C.SWEAT, lw=2.5, amp=0.3,
                      seed=770 + j)
    scene(ctx, T, gus=kw, lib=librarian(), after=after)


def shot_H5(ctx, t):         # 39.6-45.0  back to reading ... a dust bunny drifts down from the top shelf (= frame 0)
    T = 39.6 + t
    u = ease_io(prog(T, 39.6, 43.4))
    cx, cy, z = F0_CAM
    cam(ctx, lerp(HCX, cx, u), lerp(HCY - 20, cy, u), lerp(2.0, z, u))
    s = prog(T, 40.0, 42.0)
    kw = reader(lid=lerp(0.6, 0.45, s), brow=lerp(0.6, 0.0, s), mouth="wobble" if s < 0.5 else "flat",
                look=(0.15 * s, lerp(0.3, 0.85, s)))
    d = ease_io(prog(T, 41.0, 43.4))
    bx, by = bunny_idle(T)
    x, y = lerp(1180, bx, d), lerp(700, by, d)
    scene(ctx, T, gus=kw, lib=librarian(), after=lambda c: L.dust_bunny(c, x, y, 1.3, T))


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C), (4.4, 6.0, shot_D1), (6.0, 7.4, shot_D2),
    (7.4, 8.6, shot_D3), (8.6, 9.8, shot_D4), (9.8, 11.4, shot_E1), (11.4, 12.8, shot_E2), (12.8, 14.2, shot_E3),
    (14.2, 15.6, shot_E4), (15.6, 17.2, shot_E5), (17.2, 18.8, shot_F1), (18.8, 20.2, shot_F2),
    (20.2, 21.4, shot_F3), (21.4, 22.6, shot_F4), (22.6, 24.2, shot_F5), (24.2, 26.0, shot_F6),
    (26.0, 27.4, shot_G1), (27.4, 28.8, shot_G2), (28.8, 30.4, shot_G3), (30.4, 31.8, shot_G4),
    (31.8, 33.4, shot_G5), (33.4, 34.8, shot_H1), (34.8, 36.4, shot_H2), (36.4, 38.0, shot_H3),
    (38.0, 39.6, shot_H4), (39.6, DURATION + 1, shot_H5),
]
WHIPS = {9.8, 17.2}


def render_frame(frame):
    set_frame(frame)
    gt = frame / FPS
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    ctx.set_source_rgb(0, 0, 0)
    ctx.paint()
    for t0, t1, fn in SHOTS:
        if t0 <= gt < t1:
            ctx.save()
            fn(ctx, gt - t0)
            ctx.restore()
            finishing(ctx)
            if t0 in WHIPS:
                whip(ctx, gt - t0)
            break
    return surf
