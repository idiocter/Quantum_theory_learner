'use client'
import { useEffect, useRef, useState } from 'react'

// A general-relativistic ray tracer for a Schwarzschild (non-rotating) black
// hole — the same method behind the Interstellar and Event Horizon Telescope
// visuals. For every pixel we shoot a light ray *backwards* from the camera and
// integrate its null geodesic through curved spacetime:
//
//   d²r/dλ²  =  −(3/2) · h² · r / |r|⁵     (units where the Schwarzschild
//                                           radius r_s = 1, h = r × v conserved)
//
// This is the exact spatial null-geodesic equation, so the lensing geometry,
// photon ring, and horizon shadow are physically correct. The accretion disk's
// emission (temperature gradient, relativistic Doppler beaming, gravitational
// redshift) is physically motivated but simplified — full radiative transfer is
// not solved. Everything runs in a GLSL fragment shader on the GPU.

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2  uRes;
uniform float uCamAngle;   // azimuth of camera around the hole
uniform float uInclin;     // camera inclination above the disk plane
uniform float uDisk;       // 1.0 = show accretion disk

const int   STEPS = 260;
const float RS = 1.0;      // Schwarzschild radius (event horizon)
const float DISK_IN = 3.0; // ISCO ≈ 3 r_s
const float DISK_OUT = 11.0;

// ── procedural background star field (so lensing is visible) ────────────────
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 starField(vec3 dir){
  vec3 d = normalize(dir);
  vec3 col = vec3(0.0);
  for(int i=0;i<3;i++){
    float sc = 60.0 + float(i)*90.0;
    vec3 g = floor(d*sc);
    float h = hash(g);
    if(h > 0.983){ float b = pow((h-0.983)/0.017, 7.0); col += vec3(b)*vec3(0.85,0.9,1.0); }
  }
  // faint cold nebula so empty sky isn't pure black
  col += 0.015*vec3(0.25,0.2,0.45)*(0.6+0.4*d.y);
  return col;
}

// disk temperature colour: hot blue-white inner → warm → cool red outer
vec3 diskColour(float r){
  float t = clamp((r-DISK_IN)/(DISK_OUT-DISK_IN), 0.0, 1.0);
  vec3 c = mix(vec3(0.75,0.85,1.0), vec3(1.0,0.62,0.28), smoothstep(0.0,0.55,t));
  c = mix(c, vec3(0.85,0.22,0.12), smoothstep(0.55,1.0,t));
  return c;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / uRes.y;

  // camera orbiting the hole
  float dist = 17.0;
  vec3 camPos = vec3(sin(uCamAngle)*cos(uInclin), sin(uInclin), cos(uCamAngle)*cos(uInclin)) * dist;
  vec3 fwd   = normalize(-camPos);
  vec3 right = normalize(cross(vec3(0.0,1.0,0.0), fwd));
  vec3 up    = cross(fwd, right);
  float fov  = 1.15;
  vec3 dir   = normalize(fwd + uv.x*fov*right + uv.y*fov*up);

  vec3 pos = camPos;
  vec3 vel = dir;
  vec3 hvec = cross(pos, vel);
  float h2 = dot(hvec, hvec);      // conserved angular momentum²

  vec3 color = vec3(0.0);
  bool done = false;

  for(int i=0;i<STEPS;i++){
    float r2 = dot(pos,pos);
    float r  = sqrt(r2);

    if(r < RS){ color = vec3(0.0); done = true; break; }   // fell through horizon

    vec3 prev = pos;
    // exact Schwarzschild null-geodesic acceleration
    vec3 acc = -1.5 * h2 * pos / (r2*r2*r);                // r^5 in denominator
    float step = clamp(0.10*r, 0.012, 1.4);               // fine near hole, coarse far away
    vel += acc * step;
    pos += vel * step;

    // accretion-disk crossing (equatorial plane y = 0)
    if(uDisk > 0.5 && prev.y*pos.y < 0.0){
      float f = prev.y/(prev.y - pos.y);
      vec3 hit = mix(prev, pos, f);
      float rd = length(hit.xz);
      if(rd > DISK_IN && rd < DISK_OUT){
        vec3 dc = diskColour(rd);
        float bright = 1.35 * pow(DISK_IN/rd, 1.1);
        // Keplerian orbital direction of the emitting gas
        vec3 orbit = normalize(vec3(-hit.z, 0.0, hit.x));
        float beam = dot(normalize(vel), orbit);           // approaching side → +
        float doppler = pow(clamp(1.0 + 0.42*beam, 0.2, 2.0), 3.0);
        float grav = sqrt(max(1.0 - RS/rd, 0.04));          // gravitational redshift
        color += dc * bright * doppler * grav;
        done = true; break;
      }
    }

    if(r > 30.0){ color += starField(vel); done = true; break; }  // escaped to the sky
  }

  if(!done){
    // ran out of steps near the hole → almost certainly captured
    color += (dot(pos,pos) < 9.0) ? vec3(0.0) : starField(vel);
  }

  // subtle bloom on the brightest parts, then tone-map + gamma
  color += 0.15 * smoothstep(1.0, 3.0, max(color.r, max(color.g, color.b))) * color;
  color = color / (color + vec3(1.0));
  color = pow(color, vec3(0.4545));
  gl_FragColor = vec4(color, 1.0);
}
`

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh)
    gl.deleteShader(sh)
    throw new Error(log || 'shader compile failed')
  }
  return sh
}

export default function SchwarzschildBlackHole() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState(true)
  const [showDisk, setShowDisk] = useState(true)
  const [inclDeg, setInclDeg] = useState(9)

  const playingRef = useRef(playing)
  const diskRef = useRef(showDisk)
  const inclRef = useRef(inclDeg)
  playingRef.current = playing
  diskRef.current = showDisk
  inclRef.current = inclDeg

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl') as WebGLRenderingContext | null
    if (!gl) {
      setError('WebGL is not available in this browser.')
      return
    }

    let program: WebGLProgram
    try {
      const vs = compile(gl, gl.VERTEX_SHADER, VERT)
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
      program = gl.createProgram()!
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'link failed')
      }
    } catch (e) {
      setError(`Could not build the black-hole shader: ${(e as Error).message}`)
      return
    }

    gl.useProgram(program)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(program, 'uRes')
    const uCamAngle = gl.getUniformLocation(program, 'uCamAngle')
    const uInclin = gl.getUniformLocation(program, 'uInclin')
    const uDisk = gl.getUniformLocation(program, 'uDisk')

    // Cap render resolution — per-pixel geodesic integration is expensive.
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const scale = Math.min(1, 640 / Math.max(1, rect.width)) // keep ≲640px wide
      const w = Math.max(1, Math.round(rect.width * scale))
      const h = Math.max(1, Math.round((rect.width * 0.56) * scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    let raf = 0
    let angle = 0.6
    let last = performance.now()
    let inView = true

    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting }, { threshold: 0.05 })
    io.observe(canvas)

    const render = (now: number) => {
      raf = requestAnimationFrame(render)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!inView) return
      if (playingRef.current) angle += dt * 0.25
      resize()
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uCamAngle, angle)
      gl.uniform1f(uInclin, (inclRef.current * Math.PI) / 180)
      gl.uniform1f(uDisk, diskRef.current ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      gl.deleteProgram(program)
      gl.deleteBuffer(buf)
    }
  }, [])

  if (error) {
    return (
      <div className="h-64 flex items-center justify-center rounded-lg bg-void-900/40 text-slate-500 text-xs font-mono px-6 text-center">
        {error}
      </div>
    )
  }

  return (
    <div className="rounded-lg overflow-hidden border border-white/5 bg-black">
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ aspectRatio: '16 / 9' }}
        aria-label="General-relativistic ray-traced Schwarzschild black hole with accretion disk"
      />
      <div className="flex flex-wrap items-center gap-3 px-3 py-2.5 bg-void-950/80 border-t border-white/5 text-xs">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="px-3 py-1 rounded-md border border-white/10 text-slate-300 hover:border-white/25 transition-colors"
        >
          {playing ? '⏸ Pause orbit' : '▶ Orbit'}
        </button>
        <label className="flex items-center gap-2 text-slate-400">
          <input type="checkbox" checked={showDisk} onChange={(e) => setShowDisk(e.target.checked)} />
          Accretion disk
        </label>
        <label className="flex items-center gap-2 text-slate-400 flex-1 min-w-[160px]">
          Inclination
          <input
            type="range" min={2} max={80} value={inclDeg}
            onChange={(e) => setInclDeg(Number(e.target.value))}
            className="flex-1 accent-quantum-500"
          />
          <span className="font-mono text-slate-500 w-8 text-right">{inclDeg}°</span>
        </label>
      </div>
    </div>
  )
}
