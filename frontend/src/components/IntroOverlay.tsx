import { useEffect, useState } from 'react'
import OccultSeal from './OccultSeal'

interface IntroOverlayProps {
  onDone: () => void
}

// Horizontal positions (in %) for the falling blood drips.
const DRIPS = [6, 16, 27, 38, 49, 58, 69, 80, 90]

export default function IntroOverlay({ onDone }: IntroOverlayProps) {
  const [leaving, setLeaving] = useState(false)

  // Begin the "recede" animation, then unmount after it finishes.
  function dismiss() {
    if (leaving) return
    setLeaving(true)
    window.setTimeout(onDone, 700)
  }

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Reduced-motion users get a much shorter, calmer hold.
    const timer = window.setTimeout(dismiss, reduce ? 2200 : 5200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={`intro-overlay fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0d0d0d] ${
        leaving ? 'is-leaving' : ''
      }`}
      role="dialog"
      aria-label="EXHUME summoning ritual"
    >
      {/* Pulsing blood glow behind everything */}
      <div className="blood-pulse pointer-events-none absolute inset-0" aria-hidden="true" />
      {/* Darkened, candlelit corners */}
      <div className="vignette pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {/* The esoteric seal — the centrepiece of the summoning animation */}
      <OccultSeal />

      {/* Organic blood splatters */}
      <div className="splatter splatter-main pointer-events-none absolute" aria-hidden="true" />
      <div className="splatter splatter-a pointer-events-none absolute" aria-hidden="true" />
      <div className="splatter splatter-b pointer-events-none absolute" aria-hidden="true" />

      {/* Blood dripping from the top of the screen */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden"
        aria-hidden="true"
      >
        {DRIPS.map((left, i) => (
          <span
            key={i}
            className="drip"
            style={{ left: `${left}%`, animationDelay: `${(i % 5) * 0.22}s` }}
          />
        ))}
      </div>

      {/* Drifting fog at the base */}
      <div
        className="fog-layer fog-glow pointer-events-none absolute bottom-[-12rem] left-1/2 h-[28rem] w-[60rem] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        aria-hidden="true"
      />

      {/* Bleeding-in title */}
      <div className="relative z-20 text-center">
        <p className="title-bleed mb-4 font-mono text-xs uppercase tracking-[0.5em] text-[#e23b3b]">
          The Forbidden Archive
        </p>
        <h1 className="intro-title font-blackletter text-7xl tracking-widest text-[#f3e7da] sm:text-8xl md:text-9xl">
          EXHUME
        </h1>
        <div className="title-drip" aria-hidden="true" />
        <p className="title-bleed mt-6 font-mono text-[11px] uppercase tracking-[0.3em] text-[#8a8a8a]">
          summoning the spirit…
        </p>
      </div>

      {/* Always-visible escape hatch for judges */}
      <button
        onClick={dismiss}
        className="absolute right-4 top-4 z-20 rounded border border-[#2a2a2a] px-3 py-1 font-mono text-xs text-[#6b6b6b] transition-colors hover:border-blood/50 hover:text-[#e8e8e8]"
      >
        Skip ✕
      </button>
    </div>
  )
}
