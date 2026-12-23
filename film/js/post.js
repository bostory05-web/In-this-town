// HDR post chain: depth-of-field, bloom, ACES tone map, grade, vignette,
// grain, letterbox, fades and a text overlay — all in a few full-screen passes.
import * as THREE from 'three';

const quadVS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Post {
  constructor(renderer, w, h, { samples = 4, ss = 1 } = {}) {
    this.r = renderer; this.w = w; this.h = h;
    const hdr = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(w * ss, h * ss, { ...hdr, samples }); this.res = ss > 1 ? new THREE.WebGLRenderTarget(w, h, hdr) : null; // ss 2: drawn at double size, then averaged down (no crawling edges)
    this.main.depthTexture = new THREE.DepthTexture(w * ss, h * ss);
    this.main.depthTexture.type = THREE.FloatType;
    // The multisampled target resolves colour but not depth on some drivers, so use a
    // non-MSAA target as the source of truth when depth is needed.
    this.half = [new THREE.WebGLRenderTarget(w / 2, h / 2, hdr), new THREE.WebGLRenderTarget(w / 2, h / 2, hdr)];
    this.quarter = [new THREE.WebGLRenderTarget(w / 4, h / 4, hdr), new THREE.WebGLRenderTarget(w / 4, h / 4, hdr)];
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene = new THREE.Scene(); this.scene.add(this.quad);

    this.copyMat = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null } }, vertexShader: quadVS,
      fragmentShader: `uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv); }`,
    });
    // Averages the big picture as the eye sees it (gamma space, highlights capped): averaged as raw light, a thin dark line on a bright wall breaks up and crawls.
    this.resMat = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uPx: { value: new THREE.Vector2(1 / (w * ss), 1 / (h * ss)) } }, vertexShader: quadVS,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv; vec3 g(vec2 o){ return pow(clamp(texture2D(tSrc, vUv + o * uPx).rgb, 0.0, 1.15), vec3(1.0 / 2.2)); }
        void main(){ vec3 c = (g(vec2(-0.5)) + g(vec2(0.5, -0.5)) + g(vec2(-0.5, 0.5)) + g(vec2(0.5))) * 0.19 + (g(vec2(-1.5, 0.0)) + g(vec2(1.5, 0.0)) + g(vec2(0.0, -1.5)) + g(vec2(0.0, 1.5))) * 0.06; gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }`,
    });
    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: quadVS,
      fragmentShader: /* glsl */`uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
        void main(){
          vec4 s = texture2D(tSrc, vUv)*0.2270270270;
          s += (texture2D(tSrc, vUv + uDir*1.3846153846) + texture2D(tSrc, vUv - uDir*1.3846153846))*0.3162162162;
          s += (texture2D(tSrc, vUv + uDir*3.2307692308) + texture2D(tSrc, vUv - uDir*3.2307692308))*0.0702702703;
          gl_FragColor = s; }`,
    });
    this.text = document.createElement('canvas'); this.text.width = w; this.text.height = h;
    this.textTex = new THREE.CanvasTexture(this.text); this.textTex.colorSpace = THREE.SRGBColorSpace;
    this.U = {
      tColor: { value: null }, tDepth: { value: null }, tHalf: { value: null }, tQuarter: { value: null }, tText: { value: this.textTex },
      uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 10 }, uAperture: { value: 0.0 }, uTilt: { value: 0.0 },
      uBloom: { value: 0.35 }, uBloomThresh: { value: 1.0 }, uExposure: { value: 1.0 },
      uTint: { value: new THREE.Color(1, 1, 1) }, uLift: { value: new THREE.Color(0, 0, 0) }, uSat: { value: 1.0 }, uContrast: { value: 1.0 },
      uVignette: { value: 0.35 }, uGrain: { value: 0.05 }, uTime: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 },
      uShadowTint: { value: new THREE.Color(0.0, 0.018, 0.045) }, uHighTint: { value: new THREE.Color(0.045, 0.025, -0.012) }, uSplit: { value: 1.0 }, uAces: { value: 1.0 },
      uBars: { value: 0.1 }, uLogDepth: { value: renderer.capabilities.logarithmicDepthBuffer ? 1 : 0 }, uTextAlpha: { value: 0 }, uAberration: { value: 0.0015 }, uRes: { value: new THREE.Vector2(w, h) }, uSepia: { value: 0 },
    };
    this.finalMat = new THREE.ShaderMaterial({
      uniforms: this.U, vertexShader: quadVS,
      fragmentShader: /* glsl */`
        uniform sampler2D tColor, tDepth, tHalf, tQuarter, tText;
        uniform float uNear, uFar, uFocus, uAperture, uTilt, uBloom, uBloomThresh, uExposure, uSat, uContrast, uVignette, uGrain, uTime, uFade, uFlash, uBars, uTextAlpha, uAberration, uSepia;
        uniform vec3 uTint, uLift, uShadowTint, uHighTint; uniform float uSplit, uAces; uniform vec2 uRes;
        varying vec2 vUv;
        uniform float uLogDepth;
        float linDepth(float d){
          if (uLogDepth > 0.5) return exp2(d * log2(uFar + 1.0)) - 1.0; // three.js logarithmic depth
          float z = d*2.0-1.0; return (2.0*uNear*uFar)/(uFar+uNear - z*(uFar-uNear)); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          vec2 uv = vUv;
          vec2 dc = uv - 0.5;
          float ab = uAberration * dot(dc, dc) * 4.0;
          vec3 sharp = vec3(texture2D(tColor, uv + dc*ab).r, texture2D(tColor, uv).g, texture2D(tColor, uv - dc*ab).b);
          float d = linDepth(texture2D(tDepth, uv).r);
          float coc = clamp(abs(d - uFocus) / max(d, 0.001) * uAperture, 0.0, 1.0);
          coc = max(coc, clamp(abs(uv.y - 0.5)*2.0 - 0.35, 0.0, 1.0) * uTilt);
          vec3 blurred = texture2D(tHalf, uv).rgb;
          vec3 col = mix(sharp, blurred, smoothstep(0.0, 1.0, coc));
          vec3 bl = texture2D(tQuarter, uv).rgb;
          col += max(bl - uBloomThresh, 0.0) * uBloom + bl * uBloom * 0.15;
          col *= uExposure * uTint;
          col = uAces > 0.5 ? aces(col) : mix(col, 0.86 + 0.14*(1.0 - exp(-(col - 0.86)/0.14)), step(0.86, col)); // aces 0: the drawn colours as they are, only the highlights roll off
          col = pow(col, vec3(1.0/2.2));
          float l = dot(col, vec3(0.299,0.587,0.114));
          col = mix(vec3(l), col, uSat);
          col = mix(col, vec3(l)*vec3(1.07,0.95,0.78), uSepia);
          float lum = dot(col, vec3(0.299,0.587,0.114));
          col += uSplit * (uShadowTint * (1.0 - smoothstep(0.0, 0.45, lum)) + uHighTint * smoothstep(0.45, 1.0, lum));
          col = (col - 0.5)*uContrast + 0.5;
          col = col + uLift*(1.0 - col);
          col *= 1.0 - uVignette * smoothstep(0.25, 0.95, length(dc*vec2(1.25,1.0)));
          col += (hash(uv*uRes + fract(uTime*7.13)*100.0) - 0.5) * uGrain;
          col = mix(col, vec3(1.0), uFlash);
          vec4 tx = texture2D(tText, uv);
          col = mix(col, tx.rgb, tx.a * uTextAlpha);
          col *= 1.0 - uFade;
          if (abs(uv.y - 0.5) > 0.5 - uBars) col = vec3(0.0);
          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }`,
    });
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  blur(src, a, b, w, h, spread) {
    // scale > 1 (a window into a larger virtual frame): repeat passes so the blur radius grows by `scale`
    const reps = Math.max(1, Math.round((this.scale || 1) ** 2));
    for (let i = 0; i < reps; i++) {
      this.blurMat.uniforms.tSrc.value = (i ? b : src).texture; this.blurMat.uniforms.uDir.value.set(spread / w, 0); this.pass(this.blurMat, a);
      this.blurMat.uniforms.tSrc.value = a.texture; this.blurMat.uniforms.uDir.value.set(0, spread / h); this.pass(this.blurMat, b);
    }
  }
  render(scene, camera) {
    const r = this.r;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const src = this.res || this.main; if (this.res) { this.resMat.uniforms.tSrc.value = this.main.texture; this.pass(this.resMat, this.res); }
    const [h0, h1] = this.half, [q0, q1] = this.quarter;
    this.copyMat.uniforms.tSrc.value = src.texture; this.pass(this.copyMat, h0);
    this.blur(h0, h1, h0, this.w / 2, this.h / 2, 1.6);
    this.blur(h0, h1, h0, this.w / 2, this.h / 2, 2.6);
    this.copyMat.uniforms.tSrc.value = h0.texture; this.pass(this.copyMat, q0);
    this.blur(q0, q1, q0, this.w / 4, this.h / 4, 2.0);
    this.blur(q0, q1, q0, this.w / 4, this.h / 4, 4.0);
    this.U.tColor.value = src.texture; this.U.tDepth.value = this.main.depthTexture;
    this.U.tHalf.value = h0.texture; this.U.tQuarter.value = q0.texture;
    this.U.uNear.value = camera.near; this.U.uFar.value = camera.far;
    this.pass(this.finalMat, null);
  }
  // Draw overlay text. lines: [{text, font, y, color}]
  setText(lines) {
    const ctx = this.text.getContext('2d');
    ctx.clearRect(0, 0, this.w, this.h);
    const S = this.h / 720;
    for (const L of lines) {
      if (L.box) { // a rounded panel (the Shorts' countdown HUD): x, y, w, h, r as fractions of the frame width/height
        ctx.save(); ctx.globalAlpha = L.alpha ?? 1; ctx.fillStyle = L.color || 'rgba(0,0,0,0.6)';
        ctx.beginPath(); ctx.roundRect(L.x * this.w, L.y * this.h, L.w * this.w, L.h * this.h, (L.r ?? 0.02) * this.w); ctx.fill();
        if (L.stroke) { ctx.lineWidth = (L.lw ?? 0.004) * this.w; ctx.strokeStyle = L.stroke; ctx.stroke(); }
        ctx.restore(); continue;
      }
      if (L.heart) { // a drawn heart (Ep17's lives counter): x, y centre as fractions, size in px at 1080 high, color, scale
        const k = this.h / 1080, s = (L.size ?? 40) * k * (L.scale ?? 1);
        ctx.save(); ctx.globalAlpha = L.alpha ?? 1; ctx.translate(L.x * this.w, L.y * this.h); ctx.rotate(L.rot ?? 0);
        ctx.beginPath(); ctx.moveTo(0, s * 0.42);
        ctx.bezierCurveTo(-s * 0.62, -s * 0.02, -s * 0.5, -s * 0.52, 0, -s * 0.22);
        ctx.bezierCurveTo(s * 0.5, -s * 0.52, s * 0.62, -s * 0.02, 0, s * 0.42); ctx.closePath();
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10 * k; ctx.shadowOffsetY = 3 * k;
        ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.12; ctx.strokeStyle = L.stroke || '#1b1022'; ctx.stroke();
        ctx.shadowColor = 'transparent'; ctx.fillStyle = L.color || '#ff3b4a'; ctx.fill();
        if (L.shine !== false && (L.color || '').indexOf('rgba') < 0) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.13, s * 0.09, s * 0.06, -0.6, 0, 7); ctx.fill(); }
        ctx.restore(); continue;
      }
      if (L.block) { // the thumbnail's words on the living opening: heavy block letters, a black edge, a soft drop shadow
        const k = this.h / 1080, size = L.size * k * (L.scale ?? 1);
        ctx.save(); ctx.globalAlpha = L.alpha ?? 1; ctx.translate((L.x ?? 0.05) * this.w, L.y * this.h);
        ctx.font = `${size}px "${L.font || 'Anton'}"`; ctx.textAlign = L.align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
        ctx.letterSpacing = `${(L.track ?? 4) * k}px`;
        ctx.shadowColor = `rgba(0,0,0,${0.85 * (L.shadow ?? 1)})`; ctx.shadowBlur = 30 * k; ctx.shadowOffsetY = 8 * k;
        ctx.lineWidth = size * (L.edge ?? 0.07); ctx.strokeStyle = '#000'; ctx.strokeText(L.text, 0, 0);
        ctx.shadowColor = 'transparent'; ctx.fillStyle = L.color || '#fff'; ctx.fillText(L.text, 0, 0);
        ctx.restore(); ctx.letterSpacing = '0px'; continue;
      }
      ctx.font = L.font.replace(/(\d+)px/, (m, n) => `${Math.round(n * S)}px`);
      ctx.fillStyle = L.color || '#e9e1cf'; ctx.textAlign = L.align || 'center'; ctx.textBaseline = 'middle';
      if (L.spacing) ctx.letterSpacing = `${parseFloat(L.spacing) * S}px`;
      ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 24 * S;
      ctx.globalAlpha = L.alpha ?? 1;
      ctx.fillText(L.text, (L.x ?? 0.5) * this.w, L.y * this.h);
      ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
    }
    this.textTex.needsUpdate = true;
  }
}
