import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

/**
 * SpiderWebs — four classic corner webs, sized like a window frame, puffing
 * fine dust when the cursor brushes past an anchor. Pure decoration: the
 * wrapper never intercepts pointer events.
 *
 * Each web is an SVG whose anchor sits at the centre of its box
 * (viewBox −220…220); a rotation around (0,0) aims the fan into the page.
 */

interface Mote {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  dur: number
  size: number
  red: boolean
}

const COOLDOWN = 1300 // ms between puffs per web

/* Web geometry — strands radiate from the anchor (0,0) into the page. */
const WEB_ANGLES = [3, 21, 39, 57, 75, 87] // degrees, +x axis pointing into the page
const FINE_ANGLES = [12, 30, 48, 66, 81] // finer in-between strands
const WEB_RADII = [58, 110, 162, 205]

const wr = (deg: number) => (deg * Math.PI) / 180
const wpt = (r: number, deg: number) => ({
  x: +(r * Math.cos(wr(deg))).toFixed(1),
  y: +(r * Math.sin(wr(deg))).toFixed(1),
})

const STRANDS = WEB_ANGLES.map((a) => wpt(215, a))
const FINE_STRANDS = FINE_ANGLES.map((a) => wpt(168, a))
const ARCS: string[] = []
WEB_RADII.forEach((r) => {
  for (let i = 0; i < WEB_ANGLES.length - 1; i++) {
    const p1 = wpt(r, WEB_ANGLES[i])
    const p2 = wpt(r, WEB_ANGLES[i + 1])
    const c = wpt(r * 0.86, (WEB_ANGLES[i] + WEB_ANGLES[i + 1]) / 2)
    ARCS.push(`M${p1.x},${p1.y} Q${c.x},${c.y} ${p2.x},${p2.y}`)
  }
})

interface WebSpec {
  id: string
  /** Anchor as a fraction of the viewport (0..1). */
  fx: number
  fy: number
  /** Fan rotation around the anchor, degrees (fan centre = 45 + rot). */
  rot: number
  size: string
  opacity: number
  /** Radius (px) around the anchor that counts as touching the web. */
  region: number
}

const CORNER = { size: 'clamp(140px, 18vw, 240px)', opacity: 0.9, region: 200 }

/** Four webs, one in each corner — like a window frame. */
const WEBS: WebSpec[] = [
  { id: 'tl', fx: 0, fy: 0, rot: 0, ...CORNER },
  { id: 'tr', fx: 1, fy: 0, rot: 90, ...CORNER },
  { id: 'br', fx: 1, fy: 1, rot: 180, ...CORNER },
  { id: 'bl', fx: 0, fy: 1, rot: 270, ...CORNER },
]

function WebSvg({ shiver, rot }: { shiver: boolean; rot: number }) {
  return (
    <svg
      viewBox="-220 -220 440 440"
      className={`h-full w-full ${shiver ? 'web-shiver' : ''}`}
      fill="none"
    >
      <g transform={`rotate(${rot})`}>
        {/* finer in-between strands — extra detail */}
        <g stroke="rgba(240,235,228,0.3)" strokeWidth={0.7} strokeLinecap="round">
          {FINE_STRANDS.map((p, i) => (
            <line key={`f${i}`} x1={0} y1={0} x2={p.x} y2={p.y} />
          ))}
        </g>
        {/* main radial strands */}
        <g stroke="rgba(246,242,236,0.6)" strokeWidth={1.1} strokeLinecap="round">
          {STRANDS.map((p, i) => (
            <line key={`s${i}`} x1={0} y1={0} x2={p.x} y2={p.y} />
          ))}
        </g>
        {/* scalloped arcs between the strands */}
        <g stroke="rgba(246,242,236,0.45)" strokeWidth={0.9}>
          {ARCS.map((d, i) => (
            <path key={`a${i}`} d={d} />
          ))}
        </g>
      </g>
    </svg>
  )
}

export default function SpiderWebs({ disabled = false }: { disabled?: boolean }) {
  const [motes, setMotes] = useState<Mote[]>([])
  const [puffing, setPuffing] = useState<string | null>(null)
  const nextId = useRef(0)
  const cool = useRef<Record<string, number>>({})
  const timers = useRef<number[]>([])

  useEffect(() => {
    const list = timers.current
    return () => list.forEach((t) => window.clearTimeout(t))
  }, [])

  useEffect(() => {
    if (disabled) return

    let raf = 0
    let cx = -999
    let cy = -999

    const release = (x: number, y: number, webId: string) => {
      cool.current[webId] = Date.now()
      setPuffing(webId)
      const t = window.setTimeout(() => setPuffing(null), 600)
      timers.current.push(t)

      const add: Mote[] = Array.from({ length: 8 }, () => ({
        id: nextId.current++,
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        dx: (Math.random() - 0.5) * 70,
        dy: 14 + Math.random() * 58,
        dur: 2.4 + Math.random() * 1.8,
        size: 1.4 + Math.random() * 2,
        red: Math.random() < 0.35,
      }))
      setMotes((prev) => (prev.length > 48 ? prev : [...prev, ...add]))
      add.forEach((m) => {
        const mt = window.setTimeout(
          () => setMotes((p) => p.filter((q) => q.id !== m.id)),
          m.dur * 1000 + 120,
        )
        timers.current.push(mt)
      })
    }

    const check = () => {
      raf = 0
      const now = Date.now()
      const w = window.innerWidth
      const h = window.innerHeight
      for (const web of WEBS) {
        const ax = web.fx * w
        const ay = web.fy * h
        if (Math.hypot(cx - ax, cy - ay) >= web.region) continue
        if (now - (cool.current[web.id] ?? 0) < COOLDOWN) break
        release(cx, cy, web.id)
        break
      }
    }

    const onMove = (e: PointerEvent) => {
      cx = e.clientX
      cy = e.clientY
      if (!raf) raf = requestAnimationFrame(check)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [disabled])

  return (
    <div aria-hidden="true">
      {WEBS.map((w) => (
        <div
          key={w.id}
          className="web-corner"
          style={{
            left: `${w.fx * 100}%`,
            top: `${w.fy * 100}%`,
            width: w.size,
            height: w.size,
            transform: 'translate(-50%, -50%)',
            opacity: w.opacity,
          }}
        >
          <WebSvg shiver={puffing === w.id} rot={w.rot} />
        </div>
      ))}

      {motes.map((m) => (
        <span
          key={m.id}
          className="dust-mote"
          style={
            {
              left: m.x,
              top: m.y,
              width: m.size,
              height: m.size,
              background: m.red ? 'rgba(230,120,110,0.65)' : 'rgba(224,212,200,0.6)',
              '--dx': `${m.dx}px`,
              '--dy': `${m.dy}px`,
              animationDuration: `${m.dur}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
