'use client'
import { useRef, useState } from 'react'
import QuantumCanvas, { type CanvasFrame } from './QuantumCanvas'

// A black hole between you and a background star bends the star's light around
// itself. Light passing on every side is deflected inward by θ ≈ 4GM/(c²b), so a
// perfectly aligned source smears into a bright "Einstein ring". Here a movable
// background star drifts behind the hole and its lensed images trace that ring.
const STAR_COUNT = 90

interface Star { ang: number; r: number; tw: number }

export default function GravitationalLensing() {
  const stars = useRef<Star[]>([])
  const srcX = useRef(0) // background source horizontal offset, oscillates
  const einstein = useRef(0)
  const [aligned, setAligned] = useState(false)

  const init = () => {
    stars.current = Array.from({ length: STAR_COUNT }, () => ({
      ang: Math.random() * Math.PI * 2,
      r: 0.2 + Math.random() * 0.8,
      tw: Math.random() * Math.PI * 2,
    }))
    srcX.current = 0
  }
  if (stars.current.length === 0) init()
  const reset = () => { init(); setAligned(false) }

  const draw = (ctx: CanvasRenderingContext2D, { t, dt, width: W, height: H }: CanvasFrame) => {
    ctx.fillStyle = '#04030c'
    ctx.fillRect(0, 0, W, H)
    const cx = W / 2, cy = H / 2
    const R = 26 // event horizon
    const Rein = 78 // Einstein-ring radius (∝ √M)

    // Faint background star field (undeflected far-field stars).
    for (const s of stars.current) {
      const bx = cx + Math.cos(s.ang) * s.r * W * 0.7
      const by = cy + Math.sin(s.ang) * s.r * H * 0.7
      const tw = 0.4 + 0.4 * Math.sin(t * 2 + s.tw)
      ctx.fillStyle = `rgba(200,210,255,${tw * 0.5})`
      ctx.fillRect(bx, by, 1.2, 1.2)
    }

    // Background source drifts left↔right behind the hole.
    const offset = Math.sin(t * 0.5) * 150
    srcX.current = offset
    const isAligned = Math.abs(offset) < 12
    if (dt > 0) setAligned(isAligned)

    // Einstein ring — brightens as the source aligns with the hole.
    const ringGlow = isAligned ? 0.9 : Math.max(0.12, 0.5 - Math.abs(offset) / 300)
    const g = ctx.createRadialGradient(cx, cy, Rein - 6, cx, cy, Rein + 6)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(0.5, `rgba(255,220,140,${ringGlow})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.strokeStyle = `rgba(255,220,140,${ringGlow})`
    ctx.lineWidth = isAligned ? 3 : 1.5
    ctx.beginPath(); ctx.arc(cx, cy, Rein, 0, Math.PI * 2); ctx.stroke()

    // Two lensed images of the source (on opposite sides), pulled toward the ring.
    if (!isAligned) {
      const dir = Math.sign(offset) || 1
      const b = Math.abs(offset)
      // Image positions from the thin-lens equation, schematically.
      const rPlus = (b + Math.sqrt(b * b + 4 * Rein * Rein)) / 2
      const rMinus = (b - Math.sqrt(b * b + 4 * Rein * Rein)) / 2
      for (const [rr, mag] of [[rPlus, 1], [rMinus, 0.7]] as const) {
        const ix = cx + dir * rr
        ctx.beginPath(); ctx.arc(ix, cy, 4 * mag + 1.5, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,230,150,${0.85 * mag})`
        ctx.fill()
      }
      // True (unlensed) source position, dimmed, for comparison.
      ctx.beginPath(); ctx.arc(cx + offset, cy, 3, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(120,140,200,0.5)'; ctx.fill()
    }
    einstein.current = Rein

    // Event horizon (foreground).
    const glow = ctx.createRadialGradient(cx, cy, R, cx, cy, R + 30)
    glow.addColorStop(0, 'rgba(162,89,255,0.3)')
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.arc(cx, cy, R + 30, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.fillStyle = '#000'; ctx.fill()
    ctx.strokeStyle = 'rgba(162,89,255,0.8)'; ctx.lineWidth = 2; ctx.stroke()

    ctx.font = '11px monospace'
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText('deflection  θ ≈ 4GM / c²b', 12, 18)
    ctx.fillStyle = isAligned ? 'rgba(255,220,140,0.95)' : 'rgba(255,220,140,0.6)'
    ctx.fillText(isAligned ? 'aligned → Einstein ring' : 'two lensed images', 12, 34)
  }

  return (
    <QuantumCanvas draw={draw} onReset={reset} height={320} label="Gravitational lensing of a background star into an Einstein ring">
      <span className="text-[10px] font-mono ml-auto" style={{ color: aligned ? '#ffdc8c' : '#64748b' }}>
        {aligned ? 'Einstein ring' : 'lensed images'}
      </span>
    </QuantumCanvas>
  )
}
