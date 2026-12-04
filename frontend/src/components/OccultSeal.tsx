/**
 * OccultSeal — the central esoteric seal of EXHUME.
 *
 * Three stacked SVG layers (far / mid / near) so the page can shift each
 * layer at a different rate for the 2.5D parallax effect:
 *   far  — outer rings + zodiac band
 *   mid  — concentric bands + 7 planetary symbols + 4 alchemical emblems
 *   near — {7/3} heptagram + concentric rings
 *
 * Rendered on the intro (animation) page.
 * Pure SVG — no images, no dependencies.
 */

const ZODIAC = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓']
const PLANETS = ['☉', '☽', '☿', '♀', '♂', '♃', '♄'] // classical 7
// The reference seal rings the star with two script bands: a blocky red row
// and a flowing pale row. Hebrew / Greek approximate the unknown scripts and
// render as plain text on every platform.
const RED_SCRIPT = 'אבגדהוזחטיכלמנסעפצקרשת'
const WHITE_SCRIPT = 'αβγδεζηθικλμνξοπρστυφχψω'
const TEXT_PRESENTER = '\uFE0E' // force text (non-emoji) glyph style

const C = 400 // viewBox centre (800 × 800)
const R_STAR = 258
const BG = '#0d0d0d'

function pointOn(r: number, i: number, n: number) {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}

/** Polar → cartesian for an arbitrary degree angle (0° = east, −90° = top). */
function polar(r: number, deg: number) {
  const a = (deg * Math.PI) / 180
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}

/* ── {7/3} heptagram: step +3 through all seven vertices ─────────────────── */
const starPts = Array.from({ length: 7 }, (_, i) => pointOn(R_STAR, i, 7))
const starOrder = [0, 3, 6, 2, 5, 1, 4, 0]
const starD =
  starOrder
    .map((idx, i) => {
      const p = starPts[idx]
      return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    })
    .join(' ') + ' Z'

/* ── The three parallax layers ───────────────────────────────────────────── */

function FarLayer() {
  // The red script row skips the slots the planets occupy, so the two never
  // collide inside the band.
  const planetAngles = Array.from({ length: 7 }, (_, i) => -90 + (i * 360) / 7)
  const nearPlanet = (deg: number) =>
    planetAngles.some((a) => {
      let d = Math.abs(deg - a) % 360
      if (d > 180) d = 360 - d
      return d < 10
    })

  return (
    <svg viewBox="0 0 800 800" className="h-full w-full" aria-hidden="true">
      {/* faint radial spokes — the ambient starburst behind everything */}
      {Array.from({ length: 24 }, (_, k) => {
        const a = ((-90 + k * 15) * Math.PI) / 180
        return (
          <line
            key={`ray${k}`}
            x1={C + 140 * Math.cos(a)}
            y1={C + 140 * Math.sin(a)}
            x2={C + 384 * Math.cos(a)}
            y2={C + 384 * Math.sin(a)}
            stroke="#a31f1f"
            strokeWidth={0.8}
            opacity={0.07}
          />
        )
      })}
      {/* fine tick band at the very edge */}
      <circle cx={C} cy={C} r={390} stroke="#d43535" strokeWidth={7} fill="none"
        strokeDasharray="1.5 6" opacity={0.7} />
      <circle cx={C} cy={C} r={394} stroke="#c23b3b" strokeWidth={1.6} fill="none" />
      <circle cx={C} cy={C} r={386} stroke="#c23b3b" strokeWidth={1} fill="none" />
      {/* zodiac band edges */}
      <circle cx={C} cy={C} r={344} stroke="#d43535" strokeWidth={1.4} fill="none" />
      <circle cx={C} cy={C} r={340} stroke="#c23b3b" strokeWidth={1} fill="none"
        strokeDasharray="4 8" opacity={0.9} />
      <circle cx={C} cy={C} r={334} stroke="#d43535" strokeWidth={1.2} fill="none" />
      {/* the twelve signs */}
      {ZODIAC.map((sign, i) => {
        const p = pointOn(364, i, 12)
        return (
          <text
            key={sign}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={30}
            fill="#ff5c5c"
            style={{ fontFamily: "'Segoe UI Symbol','Apple Symbols','DejaVu Sans',serif" }}
          >
            {sign + TEXT_PRESENTER}
          </text>
        )
      })}
      {/* red script band — small glyphs ringing the seal between the planets */}
      {Array.from({ length: 44 }, (_, i) => {
        const deg = -90 + (i * 360) / 44
        if (nearPlanet(deg)) return null
        const p = polar(309, deg)
        return (
          <text
            key={`rs${i}`}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fill="#d43535"
            opacity={0.92}
            style={{ fontFamily: "'Segoe UI','DejaVu Sans',serif" }}
          >
            {RED_SCRIPT[i % RED_SCRIPT.length] + TEXT_PRESENTER}
          </text>
        )
      })}
      {/* double circle closing the script band */}
      <circle cx={C} cy={C} r={326} stroke="#c23b3b" strokeWidth={1} fill="none" />
      <circle cx={C} cy={C} r={322} stroke="#d43535" strokeWidth={1.4} fill="none" />
    </svg>
  )
}

function MidLayer() {
  // Four alchemical emblems, matching the reference: a bare fire triangle
  // (with inner triangle) up top, and circle-enclosed triangles on the sides.
  const emblems = [
    // N — fire: large triangle + inner triangle
    <g key="n" stroke="#ff5c5c" strokeLinejoin="round">
      <path d="M400 166 L426 208 L374 208 Z" fill={BG} strokeWidth={1.9} />
      <path d="M400 183 L414 205 L386 205 Z" fill="none" strokeWidth={1.4} />
    </g>,
    // S — water: circle + barred triangle down
    <g key="s" stroke="#ff5c5c" strokeLinejoin="round">
      <circle cx={400} cy={605} r={21} fill={BG} strokeWidth={1.8} />
      <path d="M387 593 L413 593 L400 617 Z" fill="none" strokeWidth={1.6} />
      <path d="M391 604 L409 604" fill="none" strokeWidth={1.4} />
    </g>,
    // W — earth: circle + cross inside triangle down
    <g key="w" stroke="#ff5c5c" strokeLinejoin="round">
      <circle cx={195} cy={400} r={21} fill={BG} strokeWidth={1.8} />
      <path d="M182 388 L208 388 L195 412 Z" fill="none" strokeWidth={1.6} />
      <path d="M187 397 L203 397 M195 397 L195 410" fill="none" strokeWidth={1.3} />
    </g>,
    // E — circle + triangle up
    <g key="e" stroke="#ff5c5c" strokeLinejoin="round">
      <circle cx={605} cy={400} r={21} fill={BG} strokeWidth={1.8} />
      <path d="M605 386 L619 411 L591 411 Z" fill="none" strokeWidth={1.6} />
    </g>,
  ]
  return (
    <svg viewBox="0 0 800 800" className="h-full w-full" aria-hidden="true">
      <circle cx={C} cy={C} r={276} stroke="#d43535" strokeWidth={1.2} fill="none" />
      <circle cx={C} cy={C} r={262} stroke="#d43535" strokeWidth={1} fill="none" />
      {/* pale script band, just inside the red one */}
      {Array.from({ length: 30 }, (_, i) => {
        const p = polar(285, -90 + (i * 360) / 30)
        return (
          <text
            key={`ws${i}`}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fill="#efe8e0"
            opacity={0.85}
            style={{ fontFamily: "'Segoe UI','DejaVu Sans',serif" }}
          >
            {WHITE_SCRIPT[i % WHITE_SCRIPT.length] + TEXT_PRESENTER}
          </text>
        )
      })}
      <circle cx={C} cy={C} r={205} stroke="#c23b3b" strokeWidth={0.9} fill="none" opacity={0.9} />

      {/* small discs where each heptagram point lands */}
      {starPts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={10} fill={BG} stroke="#ff4d4d" strokeWidth={1.5} />
      ))}

      {/* the four alchemical emblems sitting on the inner ring */}
      {emblems}

      {/* seven classical planets, aligned with the star's points */}
      {PLANETS.map((glyph, i) => {
        const p = pointOn(306, i, 7)
        return (
          <text
            key={glyph}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={27}
            fill="#ff7a7a"
            style={{ fontFamily: "'Segoe UI Symbol','Apple Symbols','DejaVu Sans',serif" }}
          >
            {glyph + TEXT_PRESENTER}
          </text>
        )
      })}
    </svg>
  )
}

function NearLayer() {
  return (
    <svg viewBox="0 0 800 800" className="h-full w-full" aria-hidden="true">
      {/* the seven-pointed star — draws itself in on the intro */}
      <path
        className="seal-star"
        d={starD}
        pathLength={1}
        fill="none"
        stroke="#ff4d4d"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      {/* dotted inner ring + centre ring */}
      <circle cx={C} cy={C} r={176} stroke="#c23b3b" strokeWidth={1.2} fill="none"
        strokeDasharray="1.5 9" />
      <circle cx={C} cy={C} r={118} stroke="#d43535" strokeWidth={1.3} fill="none" />
    </svg>
  )
}

/** The central esoteric seal — pure SVG, three parallax layers + red orbs. */
import type { CSSProperties } from 'react'

/** Floating red orbs that drift around the seal. */
const ORBS = [
  { x: 50, y: 6, s: 11, dur: 7.5, delay: 0, dx1: 14, dy1: -26, dx2: -8, dy2: 12 },
  { x: 84, y: 22, s: 8, dur: 9, delay: 1.2, dx1: -12, dy1: -30, dx2: 10, dy2: 14 },
  { x: 93, y: 58, s: 6, dur: 6.5, delay: 2.4, dx1: -16, dy1: -20, dx2: 8, dy2: 16 },
  { x: 72, y: 88, s: 12, dur: 10.5, delay: 0.6, dx1: 10, dy1: -34, dx2: -12, dy2: 10 },
  { x: 28, y: 88, s: 7, dur: 8, delay: 3.1, dx1: -14, dy1: -28, dx2: 12, dy2: 12 },
  { x: 7, y: 58, s: 9, dur: 9.5, delay: 1.8, dx1: 16, dy1: -22, dx2: -6, dy2: 18 },
  { x: 16, y: 22, s: 5, dur: 7, delay: 2.9, dx1: 12, dy1: -32, dx2: -10, dy2: 8 },
  { x: 78, y: 40, s: 6, dur: 11, delay: 0.3, dx1: -10, dy1: -24, dx2: 14, dy2: 14 },
  { x: 45, y: 79, s: 8, dur: 8.5, delay: 2.0, dx1: 8, dy1: -30, dx2: -14, dy2: 10 },
  { x: 22, y: 40, s: 5.5, dur: 10, delay: 3.6, dx1: 14, dy1: -18, dx2: -8, dy2: 16 },
]

export default function OccultSeal() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center opacity-95"
      aria-hidden="true"
    >
      <div className="relative aspect-square w-[min(86vmin,660px)]">
        <div className="seal-layer parallax-far absolute inset-0">
          <FarLayer />
        </div>
        <div className="seal-layer parallax-mid absolute inset-0">
          <MidLayer />
        </div>
        <div className="seal-layer parallax-near absolute inset-0">
          <NearLayer />
        </div>
        {/* floating red orbs around the seal */}
        <div className="seal-orbs parallax-mid" aria-hidden="true">
          {ORBS.map((o, i) => (
            <span
              key={i}
              className="red-orb"
              style={
                {
                  left: `${o.x}%`,
                  top: `${o.y}%`,
                  width: o.s,
                  height: o.s,
                  '--dur': `${o.dur}s`,
                  '--delay': `${o.delay}s`,
                  '--dx1': `${o.dx1}px`,
                  '--dy1': `${o.dy1}px`,
                  '--dx2': `${o.dx2}px`,
                  '--dy2': `${o.dy2}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}
