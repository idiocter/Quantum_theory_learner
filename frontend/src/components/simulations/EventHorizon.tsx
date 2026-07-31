'use client'
import { useRef, useState } from 'react'
import QuantumCanvas, { type CanvasFrame } from './QuantumCanvas'

// Light rays streaming past a black hole. Beyond the photon sphere they bend and
// escape; cross the event horizon (the Schwarzschild radius r_s = 2GM/c²) and no
// path leads back out — the ray is captured. The closer a ray's aim is to the
// centre, the more it bends; inside the capture radius it spirals in for good.
interface Ray { x: number; y: number; vx: number; vy: number; dead: number; captured: boolean }

const GM = 4200 // tuned so bending is visible at this scale (not physical units)

export default function EventHorizon() {
  const rays = useRef<Ray[]>([])
  const spawn = useRef(0)
  const stats = useRef({ captured: 0, escaped: 0 })
  const [readout, setReadout] = useState({ captured: 0, escaped: 0 })

  const reset = () => {
    rays.current = []
    spawn.current = 0
    stats.current = { captured: 0, escaped: 0 }
    setReadout({ captured: 0, escaped: 0 })
  }

  const draw = (ctx: CanvasRenderingContext2D, { dt, width: W, height: H }: CanvasFrame) => {
    ctx.fillStyle = '#04030c'
    ctx.fillRect(0, 0, W, H)
    const cx = W * 0.62, cy = H / 2
    const R = 30 // event horizon radius (r_s)
    const photon = R * 1.5 // photon sphere
    const capture = R * 2.6 // rays aimed within this spiral in

    // Gravitational well glow.
    const glow = ctx.createRadialGradient(cx, cy, R, cx, cy, R + 60)
    glow.addColorStop(0, 'rgba(162,89,255,0.35)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.arc(cx, cy, R + 60, 0, Math.PI * 2); ctx.fill()

    // Photon sphere (dashed).
    ctx.setLineDash([4, 5])
    ctx.strokeStyle = 'rgba(255,200,61,0.5)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(cx, cy, photon, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])

    // Event horizon.
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.fillStyle = '#000'; ctx.fill()
    ctx.strokeStyle = 'rgba(162,89,255,0.9)'; ctx.lineWidth = 2; ctx.stroke()

    // Spawn a fan of parallel light rays from the left.
    if (dt > 0) {
      spawn.current += dt
      while (spawn.current > 0.09) {
        spawn.current -= 0.09
        const y = 20 + Math.random() * (H - 40)
        rays.current.push({ x: -4, y, vx: 150, vy: 0, dead: 0, captured: false })
      }
    }

    const rs = rays.current
    for (let i = rs.length - 1; i >= 0; i--) {
      const r = rs[i]
      if (dt > 0 && !r.dead) {
        const dx = cx - r.x, dy = cy - r.y
        const d2 = dx * dx + dy * dy
        const d = Math.sqrt(d2)
        // Inverse-square pull toward the hole (illustrative, not GR-exact).
        const a = GM / Math.max(d2, 64)
        r.vx += (dx / d) * a * dt
        r.vy += (dy / d) * a * dt
        // Renormalise speed — light travels at a fixed speed, only its direction bends.
        const sp = Math.hypot(r.vx, r.vy)
        r.vx = (r.vx / sp) * 150
        r.vy = (r.vy / sp) * 150
        r.x += r.vx * dt
        r.y += r.vy * dt
        if (d < R) { r.captured = true; r.dead = 1; stats.current.captured++ }
        else if (r.x > W + 4 || r.y < -4 || r.y > H + 4) { r.dead = 1; stats.current.escaped++ }
      }
      if (r.dead && !r.captured) { rs.splice(i, 1); continue }
      if (r.captured) { rs.splice(i, 1); continue }

      const dist = Math.hypot(cx - r.x, cy - r.y)
      const near = dist < capture
      ctx.beginPath(); ctx.arc(r.x, r.y, 1.6, 0, Math.PI * 2)
      ctx.fillStyle = near ? 'rgba(255,120,90,0.95)' : 'rgba(110,231,224,0.9)'
      ctx.fill()
    }

    if (dt > 0) setReadout({ ...stats.current })

    ctx.font = '11px monospace'
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText('event horizon  r_s = 2GM/c²', 12, 18)
    ctx.fillStyle = 'rgba(255,200,61,0.85)'
    ctx.fillText('photon sphere  1.5 r_s', 12, 34)
  }

  return (
    <QuantumCanvas draw={draw} onReset={reset} height={320} label="Light rays bending around and falling into a black hole">
      <span className="text-[10px] text-slate-600 font-mono ml-auto">
        captured {readout.captured} · escaped {readout.escaped}
      </span>
    </QuantumCanvas>
  )
}
