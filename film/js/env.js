// Sky dome and ocean surface. The wave function exists twice — in GLSL for
// the surface and in JS for buoyancy — and the two must stay identical.
import * as THREE from 'three';

// [wavelength m, relative amplitude, direction radians, phase]
export const WAVES = [
  [64, 0.36, 0.25, 0.0],
  [33, 0.22, -0.55, 1.3],
  [19, 0.14, 1.05, 2.1],
  [10.5, 0.08, 2.1, 4.0],
  [5.7, 0.045, -1.35, 0.7],
  [3.3, 0.025, 0.65, 5.2],
];
const SHARP = 1.6;

export function waveHeight(x, z, t, amp) {
  let h = 0;
  for (const [L, a, dir, ph] of WAVES) {
    const k = (2 * Math.PI) / L, w = Math.sqrt(9.8 * k);
    const s = Math.sin(k * (Math.cos(dir) * x + Math.sin(dir) * z) - w * t + ph);
    h += a * (2 * Math.pow((s + 1) / 2, SHARP) - 0.85);
  }
  return h * amp;
}

// Sample ocean under a hull footprint and return {y, pitch, roll}.
export function buoyancy(x, z, heading, t, amp, length = 30, beam = 8) {
  const fx = Math.cos(heading) * length * 0.4, fz = -Math.sin(heading) * length * 0.4;
  const sx = Math.sin(heading) * beam * 0.5, sz = Math.cos(heading) * beam * 0.5;
  const hb = waveHeight(x + fx, z + fz, t, amp), hs = waveHeight(x - fx, z - fz, t, amp);
  const hp = waveHeight(x + sx, z + sz, t, amp), hst = waveHeight(x - sx, z - sz, t, amp);
  return {
    y: (hb + hs + hp + hst) / 4,
    pitch: Math.atan2(hb - hs, length * 0.8),
    roll: Math.atan2(hp - hst, beam),
  };
}

const WAVE_GLSL = /* glsl */`
  const int NW = ${WAVES.length};
  uniform vec4 uWaves[NW];
  uniform vec4 uRipple; // x, z, age (s), height — rings spreading from a splash (shading only)
  float rippleH(vec2 p){
    if (uRipple.w <= 0.0) return 0.0;
    float d = length(p - uRipple.xy), front = uRipple.z * 1.6;
    float env = exp(-pow((d - front) / (0.6 + uRipple.z * 0.35), 2.0)) / (1.0 + d * 0.5);
    return uRipple.w * env * sin(d * 5.0 - uRipple.z * 8.0);
  }
  float waveH(vec2 p, float t){
    float h = 0.0;
    for(int i=0;i<NW;i++){
      vec4 W = uWaves[i];
      float k = 6.2831853 / W.x;
      float w = sqrt(9.8*k);
      float s = sin(k*(cos(W.z)*p.x + sin(W.z)*p.y) - w*t + PHASE(i));
      h += W.y * (2.0*pow((s+1.0)*0.5, ${SHARP.toFixed(2)}) - 0.85);
    }
    return h * uAmp;
  }
`;

const NOISE_GLSL = /* glsl */`
  float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
    return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5;} return s; }
`;

const SKY_GLSL = /* glsl */`
  uniform vec3 uZenith, uHorizon, uSunDir, uSunColor, uCloudColor, uFogColor;
  uniform float uSunSize, uCloudCover, uFlash, uTime, uHorizonFog;
  vec3 skyColor(vec3 d, bool clouds){
    float y = max(d.y, 0.0);
    vec3 c = mix(uHorizon, uZenith, pow(y, 0.45));
    float sd = max(dot(d, uSunDir), 0.0);
    c += uSunColor * (pow(sd, 6.0)*0.35 + pow(sd, 60.0)*0.6);
    c += uSunColor * smoothstep(1.0 - 0.0006*uSunSize, 1.0 - 0.0003*uSunSize, sd) * 8.0;
    if (clouds && uCloudCover > 0.0) {
      vec2 cp = d.xz / (d.y + 0.12) * 1.6 + vec2(uTime*0.02, uTime*0.008);
      float n = fbm(cp);
      float cov = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover + 0.35, n);
      vec3 cc = uCloudColor * (0.65 + 0.6*fbm(cp*2.3 + 4.0));
      cc += uSunColor * pow(sd, 4.0) * 0.4 * (1.0 - cov*0.5);
      c = mix(c, cc, cov * smoothstep(0.0, 0.15, d.y));
      c += vec3(0.55,0.6,0.8) * uFlash * (0.4 + n);
    }
    c = mix(c, uFogColor, 1.0 - smoothstep(-0.02, uHorizonFog, d.y));
    return c;
  }
`;

export function makeEnvUniforms() {
  return {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(0.2, 0.3, 0.45) },
    uHorizon: { value: new THREE.Color(0.8, 0.6, 0.5) },
    uFogColor: { value: new THREE.Color(0.7, 0.6, 0.55) },
    uSunDir: { value: new THREE.Vector3(0, 0.1, -1).normalize() },
    uSunColor: { value: new THREE.Color(1.5, 0.9, 0.5) },
    uCloudColor: { value: new THREE.Color(0.5, 0.45, 0.45) },
    uSunSize: { value: 1 },
    uCloudCover: { value: 0.3 },
    uFlash: { value: 0 },
    uHorizonFog: { value: 0.12 },
    uFogDensity: { value: 0.004 },
    // ocean
    uAmp: { value: 0.3 },
    uWaves: { value: WAVES.map((w) => new THREE.Vector4(w[0], w[1], w[2], w[3])) },
    uDeep: { value: new THREE.Color(0.01, 0.04, 0.06) },
    uSSS: { value: new THREE.Color(0.02, 0.12, 0.12) },
    uFoam: { value: 0 },
    uRipple: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGlow: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, // xz, radius, intensity
    uGlowColor: { value: new THREE.Color(0.2, 0.7, 1.6) },
    uBeast: { value: new THREE.Vector4(0, 0, 0, 0) }, // x, z, heading, intensity
    uBeastSize: { value: new THREE.Vector2(40, 9) },
    uLamp: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, // xyz, intensity
    uLampColor: { value: new THREE.Color(1.0, 0.55, 0.2) },
    uUnderFog: { value: new THREE.Color(0.0, 0.02, 0.04) },
    // optional island: heightfield texture → shallow water + surf at the true waterline
    uHull: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uHullLB: { value: [new THREE.Vector2(15, 4), new THREE.Vector2(4.3, 1.25)] },
    uIsleTex: { value: null }, uIsleBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uIsleY: { value: 0 }, uIsleK: { value: 0 },
  };
}

export function createSky(U) {
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition);
        vec4 p = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: NOISE_GLSL + SKY_GLSL + /* glsl */`
      varying vec3 vDir;
      void main(){ gl_FragColor = vec4(skyColor(normalize(vDir), true), 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  m.frustumCulled = false;
  m.renderOrder = -10;
  // centred on the camera in the same frame: the renderer reads matrixWorld right after this, so update it here
  // (with the position alone the dome lagged a frame, and a cut that moved the camera ~1 km showed black sky)
  m.onBeforeRender = (r, s, cam) => { m.position.copy(cam.position); m.updateMatrixWorld(); };
  return m;
}

export function createOcean(U, size = 700, seg = 320) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const phaseFn = `#define PHASE(i) (uWaves[i].w)\n`;
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    vertexShader: phaseFn + `uniform float uTime, uAmp;\n` + WAVE_GLSL + /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vW; varying float vH;
      void main(){
        vec4 w = modelMatrix*vec4(position,1.0);
        float h = waveH(w.xz, uTime);
        w.y += h; vW = w.xyz; vH = h;
        gl_Position = projectionMatrix*viewMatrix*w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: phaseFn + `uniform float uAmp, uFogDensity, uFoam;\n` + NOISE_GLSL + SKY_GLSL + WAVE_GLSL + /* glsl */`
      uniform vec3 uDeep, uSSS, uGlowColor, uLampColor, uUnderFog;
      uniform vec4 uGlow[6]; uniform vec4 uBeast; uniform vec2 uBeastSize; uniform vec4 uLamp[2];
      uniform vec4 uHull[2]; uniform vec2 uHullLB[2];
      uniform sampler2D uIsleTex; uniform vec4 uIsleBox; uniform float uIsleY, uIsleK;
      #include <logdepthbuf_pars_fragment>
      varying vec3 vW; varying float vH;
      vec2 detailGrad(vec2 p){
        float e = 0.08;
        float a = fbm(p*0.45 + vec2(uTime*0.25, uTime*0.18));
        float bx = fbm((p+vec2(e,0.0))*0.45 + vec2(uTime*0.25, uTime*0.18));
        float bz = fbm((p+vec2(0.0,e))*0.45 + vec2(uTime*0.25, uTime*0.18));
        return vec2(bx-a, bz-a)/e;
      }
      void main(){
        #include <logdepthbuf_fragment>
        float dist = length(cameraPosition - vW);
        float e = 0.25 + dist*0.004;
        float h0 = waveH(vW.xz, uTime) + rippleH(vW.xz);
        float hx = waveH(vW.xz + vec2(e,0.0), uTime) + rippleH(vW.xz + vec2(e,0.0));
        float hz = waveH(vW.xz + vec2(0.0,e), uTime) + rippleH(vW.xz + vec2(0.0,e));
        vec3 N = normalize(vec3(-(hx-h0)/e, 1.0, -(hz-h0)/e));
        vec2 dg = detailGrad(vW.xz) * (0.35 + uAmp*0.15) / (1.0 + dist*0.02);
        N = normalize(N + vec3(-dg.x, 0.0, -dg.y));
        vec3 V = normalize(cameraPosition - vW);

        // --- glow from below (the lights) ---
        vec3 glow = vec3(0.0); float shade = 0.0;
        for (int i=0;i<6;i++){
          vec4 g = uGlow[i];
          if (g.w <= 0.0) continue;
          float d = length(vW.xz - g.xy);
          float wob = 0.75 + 0.25*sin(uTime*2.0 + float(i)*1.7 + vW.x*0.3);
          glow += uGlowColor * g.w * exp(-d*d/(g.z*g.z)) * wob;
        }
        if (uBeast.w > 0.0) {
          vec2 q = vW.xz - uBeast.xy;
          float c = cos(uBeast.z), s = sin(uBeast.z);
          q = vec2(c*q.x + s*q.y, -s*q.x + c*q.y);
          float body = exp(-pow(q.x/uBeastSize.x, 2.0)*2.0 - pow(q.y/(uBeastSize.y*(1.0 - 0.5*smoothstep(-1.0,1.0,q.x/uBeastSize.x))), 2.0)*2.0);
          float spots = smoothstep(0.6, 0.95, vnoise(q*0.18 + 3.0)) * step(abs(q.y), uBeastSize.y*0.9);
          if (uGlowColor.r < 0.0) shade = uBeast.w * (body*0.9 + spots*body*1.2);   // a negative colour: a dark shape below
          else glow += uGlowColor * uBeast.w * (body*0.9 + spots*body*1.2);
        }

        vec3 col;
        if (gl_FrontFacing) {
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          float fres = 0.02 + 0.98*pow(1.0 - max(dot(N,V),0.0), 5.0);
          vec3 sky = skyColor(R, true);
          float crest = clamp((vH/(uAmp+0.001))*0.8 + 0.3, 0.0, 1.0);
          vec3 water = uDeep + uSSS * crest * (0.4 + max(dot(V, -uSunDir), 0.0)) * length(uSunColor);
          col = mix(water, sky, fres);
          float sd = max(dot(R, uSunDir), 0.0);
          col += uSunColor * (pow(sd, 350.0)*6.0 + pow(sd, 40.0)*0.25);
          for (int i=0;i<2;i++){
            if (uLamp[i].w <= 0.0) continue;
            vec3 L = normalize(uLamp[i].xyz - vW);
            float ld = length(uLamp[i].xyz - vW);
            float sp = pow(max(dot(R, L),0.0), 120.0);
            col += uLampColor * uLamp[i].w * sp * 18.0 / (1.0 + ld*0.08);
          }
          float foam = smoothstep(0.55, 0.95, crest) * smoothstep(0.45, 0.75, fbm(vW.xz*0.25 + uTime*0.3)) * uFoam;
          // hulls sitting in the water: contact shadow + a thin foam line along the waterline
          for (int i = 0; i < 2; i++) {
            if (uHull[i].w <= 0.0) continue;
            vec2 d = vW.xz - uHull[i].xy; float c = cos(uHull[i].z), s = sin(uHull[i].z);
            vec2 l = vec2(d.x * c - d.y * s, d.x * s + d.y * c) / uHullLB[i];
            float e = length(vec2(l.x, l.y * (1.0 + 0.35 * max(l.x, 0.0))));
            col *= 1.0 - 0.45 * uHull[i].w * (1.0 - smoothstep(0.95, 1.5, e));
            foam = max(foam, 0.6 * uHull[i].w * (1.0 - smoothstep(0.0, 0.04, abs(e - 1.0))) * (0.45 + 0.55 * fbm(vW.xz * 2.0 + uTime)));
          }
          if (uIsleK > 0.0) {
            vec2 iu = (vW.xz - uIsleBox.xy) / uIsleBox.zw;
            if (iu.x > 0.0 && iu.x < 1.0 && iu.y > 0.0 && iu.y < 1.0) {
              float depth = vW.y - (texture2D(uIsleTex, iu).r + uIsleY);
              float sh = (1.0 - smoothstep(0.0, 9.0, depth)) * uIsleK;
              float lit = 0.12 + 0.9 * max(uSunDir.y, 0.0) * length(uSunColor);
              vec3 shallow = mix(vec3(0.05, 0.34, 0.36), vec3(0.42, 0.82, 0.74), 1.0 - smoothstep(0.0, 3.0, depth)) * lit;
              col = mix(col, shallow + sky * fres * 0.6, sh * 0.8);
              float surf = (1.0 - smoothstep(0.0, 0.55, depth)) * smoothstep(0.35, 0.65, fbm(vW.xz * 0.6 + vec2(uTime * 0.4, 0.0)) + 0.35 * sin(depth * 9.0 - uTime * 2.2));
              foam = max(foam, surf * uIsleK);
            }
          }
          col = mix(col, vec3(0.75,0.8,0.82) * (0.3 + length(uSunColor)*0.4 + uFlash), foam);
          col += glow * (1.0 - fres*0.5);
          col *= 1.0 - clamp(shade, 0.0, 1.0) * vec3(0.78, 0.6, 0.48) * (1.0 - fres*0.6);   // the dark shape: deep navy, not black
          float f = 1.0 - exp(-pow(uFogDensity*dist, 2.0));
          col = mix(col, uFogColor + vec3(0.5,0.6,0.8)*uFlash*0.15, f);
        } else {
          // seen from below
          float c = max(dot(-N, V), 0.0);
          vec3 win = mix(uUnderFog*2.5, uZenith*0.9 + uSunColor*0.15, pow(c, 3.0));
          col = win + vec3(0.4,0.5,0.7)*uFlash*0.6*c + glow*0.6;
          float f = 1.0 - exp(-pow(0.03*dist, 2.0));
          col = mix(col, uUnderFog, f*0.7);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  // Keep the surface centred under the camera; waves are in world space so this is seamless.
  m.onBeforeRender = (r, s, cam) => {
    m.position.x = Math.round(cam.position.x / 4) * 4;
    m.position.z = Math.round(cam.position.z / 4) * 4;
  };
  return m;
}
