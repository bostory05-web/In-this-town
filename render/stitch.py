"""Join the halves into one stream with ONE set of headers: half 2 gets the PPS of half 1 (pic_init_qp 27 instead of 26),
so every slice_qp_delta of half 2 goes down by 1. Nothing is re-encoded. Run with the cbenv Python (PyAV).
Ep24: stitch.py 4 6 5 1 1 2 1 build/ep24 13597  (the numbers come from `ffmpeg -bsf:v trace_headers`)."""
import av, re, sys
B, CUT = sys.argv[8].rstrip('/') + '/', int(sys.argv[9])   # build folder with send_h1.mp4 / send_h2.mp4, first frame of half 2
def avcc(x):
    n = x[5] & 31; p = 6; sps = []; pps = []
    for _ in range(n): l = int.from_bytes(x[p:p+2], 'big'); sps.append(x[p+2:p+2+l]); p += 2 + l
    m = x[p]; p += 1
    for _ in range(m): l = int.from_bytes(x[p:p+2], 'big'); pps.append(x[p+2:p+2+l]); p += 2 + l
    return sps, pps
class R:
    def __init__(s, b): s.v = ''.join(f'{c:08b}' for c in b); s.p = 0
    def u(s, n): r = int(s.v[s.p:s.p+n], 2) if n else 0; s.p += n; return r
    def ue(s):
        z = 0
        while s.v[s.p] == '0': z += 1; s.p += 1
        return s.u(z + 1) - 1
    def se(s): k = s.ue(); return (k + 1) // 2 if k & 1 else -(k // 2)
def ue(v): b = f'{v+1:b}'; return '0' * (len(b) - 1) + b
def se(v): return ue(2 * v - 1 if v > 0 else -2 * v)
unesc = lambda b: b.replace(b'\0\0\3', b'\0\0')
esc = lambda b: re.sub(rb'\x00\x00(?=[\x00-\x03])', b'\0\0\3', b)
FN, POC, L0, L1, WP, WB, DB = [int(x) for x in sys.argv[1:8]]   # frame_num bits, poc bits, default refs, weights, deblock flag
def fix(nal, d):
    h = nal[0]; t = h & 31; ref = (h >> 5) & 3
    if t not in (1, 5): return nal
    raw = unesc(nal[1:]); r = R(raw[:160])
    r.ue(); st = r.ue() % 5; r.ue(); r.u(FN)
    if t == 5: r.ue()
    r.u(POC); P, Bs, I = st == 0, st == 1, st == 2; assert P or Bs or I
    n0, n1 = L0, L1
    if Bs: r.u(1)
    if not I and r.u(1):
        n0 = r.ue() + 1
        if Bs: n1 = r.ue() + 1
    for _ in range(0 if I else 2 if Bs else 1):
        if r.u(1):
            while r.ue() != 3: r.ue()
    if (WP and P) or (WB == 1 and Bs):
        r.ue(); r.ue()
        for n in ([n0, n1] if Bs else [n0]):
            for _ in range(n):
                if r.u(1): r.se(); r.se()
                if r.u(1): [r.se() for _ in range(4)]
    if ref:
        if t == 5: r.u(2)
        elif r.u(1):
            while True:
                op = r.ue()
                if op == 0: break
                if op != 5: r.ue()
                if op == 3: r.ue()
    if not I: assert r.ue() < 3
    a = r.p; q = r.se(); b = r.p
    if DB and r.ue() != 1: r.se(); r.se()
    e = r.p; al = -e % 8; assert r.v[e:e+al] == '1' * al, 'the header was not read right'
    bits = r.v[:a] + se(q + d) + r.v[b:e]; bits += '1' * (-len(bits) % 8)
    out = esc(int(bits, 2).to_bytes(len(bits) // 8, 'big') + raw[(e + al) // 8:])
    return nal[:1] + out + (b'\3' if out[-1] == 0 else b'')
i1, i2 = av.open(B + 'send_h1.mp4'), av.open(B + 'send_h2.mp4'); v1, v2 = i1.streams.video[0], i2.streams.video[0]
(s1, p1), (s2, p2) = avcc(bytes(v1.codec_context.extradata)), avcc(bytes(v2.codec_context.extradata))
print('same SPS', s1 == s2, 'PPS', p1[0].hex(), p2[0].hex()); assert s1 == s2
o = av.open(B + 'send_v.mp4', 'w'); ov = o.add_stream_from_template(v1) if hasattr(o, 'add_stream_from_template') else o.add_stream(template=v1)
n = 0
for k, (inp, s) in enumerate(((i1, v1), (i2, v2))):
    off = CUT * 512 * k
    for p in inp.demux(s):
        if p.dts is None: continue
        data = bytes(p)
        if k:
            q = 0; out = b''
            while q < len(data):
                l = int.from_bytes(data[q:q+4], 'big'); x = fix(data[q+4:q+4+l], -1); out += len(x).to_bytes(4, 'big') + x; q += 4 + l
            data = out
        w = av.Packet(data); w.pts = p.pts + off; w.dts = p.dts + off; w.duration = p.duration; w.time_base = s.time_base; w.is_keyframe = p.is_keyframe; w.stream = ov; o.mux(w); n += 1
o.close(); print('packets', n, 'STITCH_DONE')
