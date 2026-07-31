'use client'
import { useRef, useState } from 'react'
import QuantumCanvas, { type CanvasFrame } from './QuantumCanvas'

// Two identical clocks: one far away, one lowered toward the event horizon. Deep
// in the gravity well time runs slow — the local clock ticks at √(1 − r_s/r) of
// the distant clock's rate. At the horizon (r = r_s) that factor hits zero and,
// to the far observer, the falling clock appears to freeze and redshift away.
export default function GravitationalTimeDilation() {
  const farAngle = useRef(0)
  const nearAngle = useRef(0)
  const [readout, setReadout] = useState({ r: 6, factor: 1 })

  const reset = () => {
    farAngle.current = 0
    nearAngle.current = 0
    setReadout({ r: 6, factor: 1 })
  }

  const drawClock = (
    ctx: CanvasRenderingContext2D,
    x: number, y: number, radius: number, angle: number,
    ring: string, hand: string,
  ) => {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(10,7,25,0.9)'; ctx.fill()
    ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(a) * (radius - 4), y + Math.sin(a) * (radius - 4))
      ctx.lineTo(x + Math.cos(a) * (radius - 1), y + Math.sin(a) * (radius - 1))
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angle - Math.PI / 2) * (radius - 8), y + Math.sin(angle - Math.PI / 2) * (radius - 8))
    ctx.strokeStyle = hand; ctx.lineWidth = 2.5; ctx.stroke()
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fillStyle = hand; ctx.fill()
  }

  const draw = (ctx: CanvasRenderingContext2D, { t, dt, width: W, height: H }: CanvasFrame) => {
    ctx.fillStyle = '#04030c'
    ctx.fillRect(0, 0, W, H)
    const holeX = W - 40, cy = H / 2
    const R = 34 // event horizon radius

    // The lowered observer's radius oscillates from far (6 r_s) to just above r_s.
    const r = 3.5 + 2.5 * Math.cos(t * 0.4) // in units of r_s, range ~[1.0, 6.0]
    const factor = r > 1 ? Math.sqrt(1 - 1 / r) : 0 // √(1 − r_s/r)

    // Advance the two clocks: far ticks at full rate, near is dilated.
    if (dt > 0) {
      farAngle.current += dt * 1.6
      nearAngle.current += dt * 1.6 * factor
      setReadout({ r, factor })
    }

    // Radial gravity well toward the hole.
    const glow = ctx.createRadialGradient(holeX, cy, R, holeX, cy, R + 120)
    glow.addColorStop(0, 'rgba(162,89,255,0.28)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.arc(holeX, cy, R + 120, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(holeX, cy, R, 0, Math.PI * 2)
    ctx.fillStyle = '#000'; ctx.fill()
    ctx.strokeStyle = 'rgba(162,89,255,0.85)'; ctx.lineWidth = 2; ctx.stroke()

    // Map the observer radius to a screen x between the far clock and the horizon.
    const farX = 70
    const nearX = holeX - R - 26 - (r - 1) * 14
    const nearClamped = Math.min(nearX, holeX - R - 20)

    // Redshift: light from the near clock reddens as factor → 0.
    const hue = 260 - factor * 60 // violet(far)→red(near) schematic
    const nearRing = `hsl(${20 + factor * 40}, 90%, ${45 + factor * 15}%)`

    drawClock(ctx, farX, cy, 26, farAngle.current, 'rgba(110,231,224,0.9)', '#6ee7e0')
    drawClock(ctx, nearClamped, cy, 24, nearAngle.current, nearRing, `hsl(${20 + factor * 40},90%,65%)`)

    // Labels.
    ctx.font = '11px monospace'
    ctx.fillStyle = 'rgba(110,231,224,0.9)'
    ctx.fillText('distant clock', farX - 32, cy + 44)
    ctx.fillStyle = nearRing
    ctx.fillText('lowered clock', nearClamped - 34, cy + 42)

    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText('dt_local/dt_far = √(1 − r_s/r)', 12, 18)
    ctx.fillStyle = '#a259ff'
    ctx.fillText(`r = ${r.toFixed(2)} r_s → rate ${factor.toFixed(2)}×`, 12, 34)
    void hue
  }

  return (
    <QuantumCanvas draw={draw} onReset={reset} height={300} label="Gravitational time dilation between a distant and a lowered clock">
      <span className="text-[10px] text-slate-600 font-mono ml-auto">
        r {readout.r.toFixed(1)} r_s · rate {readout.factor.toFixed(2)}×
      </span>
    </QuantumCanvas>
  )
}
