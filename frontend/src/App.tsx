import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ModernizationResult, ParseResult } from './api/types'
import AstSummaryPanel from './components/AstSummaryPanel'
import CursorGlow from './components/CursorGlow'
import IntroOverlay from './components/IntroOverlay'
import ModernizationPanel from './components/ModernizationPanel'
import OuijaBoard from './components/OuijaBoard'
import SpiderWebs from './components/SpiderWebs'
import Uploader from './components/Uploader'

type Stage = 'upload' | 'parsing' | 'ast-ready'

const CREEPY_PHRASES = ['IT WAKES', 'STILL ALIVE', 'COME FORTH']
const REFUSAL_PHRASES = ["SPIRIT WON'T COME", 'IT REFUSES']
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]

/** Hand-built voodoo doll that hangs beside the title (pure SVG, no deps).
 *  Realistic burlap weave + spherical shading, muted occult palette. */
function VoodooDoll({ mirror = false }: { mirror?: boolean }) {
  const edge = '#4a3b26'
  const stitch = '#2e2820'
  return (
    <svg
      width="196"
      height="359"
      viewBox="0 0 120 220"
      fill="none"
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <defs>
        {/* burlap weave texture */}
        <pattern id="vb-weave" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#93805e" />
          <path d="M0 1 H4 M0 3 H4" stroke="#7d6b4d" strokeWidth="0.7" opacity="0.55" />
          <path d="M1 0 V4 M3 0 V4" stroke="#a3906c" strokeWidth="0.6" opacity="0.4" />
        </pattern>
        {/* spherical shading — light from the upper left */}
        <radialGradient id="vb-shade" cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.5" />
        </radialGradient>
      </defs>

      {/* hanging string + pin */}
      <circle cx="60" cy="6" r="3.5" fill="#8a8a8a" stroke="#3f3f3f" strokeWidth="1.2" />
      <path d="M60 9.5 L60 44" stroke="#c9c2b6" strokeWidth="1.2" />

      {/* head */}
      <ellipse cx="60" cy="68" rx="26" ry="24" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      <ellipse cx="60" cy="68" rx="26" ry="24" fill="url(#vb-shade)" />
      {/* seam + stitches */}
      <path d="M60 46 L60 90" stroke={stitch} strokeWidth="1.1" />
      <path d="M55 53 H65 M55 62 H65 M55 71 H65 M55 80 H65" stroke={stitch} strokeWidth="0.9" />
      {/* worn mismatched button eyes */}
      <circle cx="50" cy="64" r="5.5" fill="#1c1a17" stroke="#0d0c0a" strokeWidth="1.2" />
      <circle cx="48.6" cy="62.8" r="0.9" fill="#3a3733" />
      <circle cx="51.4" cy="62.8" r="0.9" fill="#3a3733" />
      <circle cx="48.6" cy="65.2" r="0.9" fill="#3a3733" />
      <circle cx="51.4" cy="65.2" r="0.9" fill="#3a3733" />
      <circle cx="71" cy="64" r="5.5" fill="#8f2b2b" stroke="#5c1717" strokeWidth="1.2" />
      <circle cx="69.6" cy="62.8" r="0.9" fill="#4a1414" />
      <circle cx="72.4" cy="62.8" r="0.9" fill="#4a1414" />
      <circle cx="69.6" cy="65.2" r="0.9" fill="#4a1414" />
      <circle cx="72.4" cy="65.2" r="0.9" fill="#4a1414" />
      {/* stitched mouth */}
      <path d="M49 80 Q60 87 71 80" stroke={stitch} strokeWidth="1.4" fill="none" />
      <path
        d="M53 79.5 L52 83.5 M57.5 82 L56.8 85.8 M62.5 82 L63.2 85.8 M67 79.5 L68 83.5"
        stroke={stitch}
        strokeWidth="0.9"
      />
      {/* iron nails */}
      <path d="M77 55 L87 45" stroke="#4a4a4a" strokeWidth="2.2" />
      <circle cx="88" cy="44" r="2.3" fill="#6a6a6a" stroke="#333" strokeWidth="0.9" />
      {/* body */}
      <rect x="38" y="92" width="44" height="52" rx="13" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      <rect x="38" y="92" width="44" height="52" rx="13" fill="url(#vb-shade)" />
      {/* arms */}
      <rect x="8" y="100" width="34" height="12" rx="6" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      <rect x="78" y="100" width="34" height="12" rx="6" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      {/* legs */}
      <rect x="40" y="142" width="14" height="40" rx="6" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      <rect x="66" y="142" width="14" height="40" rx="6" fill="url(#vb-weave)" stroke={edge} strokeWidth="1.3" />
      {/* faded threads at the wrists */}
      <path d="M14 101 V111 M17 101 V111" stroke="#8f3b3b" strokeWidth="1.1" />
      <path d="M20 101 V111" stroke="#3b5a8f" strokeWidth="1.1" />
      <path d="M100 101 V111 M103 101 V111" stroke="#8f3b3b" strokeWidth="1.1" />
      <path d="M97 101 V111" stroke="#a08b3f" strokeWidth="1.1" />
      {/* ankle threads */}
      <path d="M42 171 H51 M42 175 H51" stroke="#3b5a8f" strokeWidth="1.1" />
      <path d="M69 171 H78 M69 175 H78" stroke="#8f3b3b" strokeWidth="1.1" />
      {/* dried-blood heart patch */}
      <path
        d="M68 111 C 66.5 108 62 107.5 61.7 110.8 C 61.4 114 68 119.5 68 119.5 C 68 119.5 74.6 114 74.3 110.8 C 74 107.5 69.5 108 68 111 Z"
        fill="#7a1f1f"
        stroke="#4a0f0f"
        strokeWidth="1.2"
      />
      <path
        d="M64.5 111.8 L66 113.3 M70 111.8 L71.5 113.3 M67 115.8 L68.5 117.3"
        stroke="#c9b8a8"
        strokeWidth="0.8"
        opacity="0.7"
      />
      {/* nail in the body */}
      <path d="M41 127 L31 133" stroke="#4a4a4a" strokeWidth="2.2" />
      <circle cx="30" cy="134" r="2.3" fill="#6a6a6a" stroke="#333" strokeWidth="0.9" />
    </svg>
  )
}



export default function App() {
  const [showIntro, setShowIntro] = useState(true)
  const [stage, setStage] = useState<Stage>('upload')
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)
  const [modernizationResult, setModernizationResult] =
    useState<ModernizationResult | null>(null)

  // ── Spirit-board + summon-ritual state ───────────────────────────────────
  const [ouijaVisible, setOuijaVisible] = useState(false)
  const [ouijaPhrases, setOuijaPhrases] = useState<string[]>([])
  const [spellId, setSpellId] = useState(0)
  const [pulseId, setPulseId] = useState(0) // >0 while the summon light plays
  const [ouijaPointNo, setOuijaPointNo] = useState(false) // error → planchette parks on NO

  // Fade the summon light effects out once they finish.
  useEffect(() => {
    if (!pulseId) return
    const t = window.setTimeout(() => setPulseId(0), 2300)
    return () => window.clearTimeout(t)
  }, [pulseId])

  // Spectral motes — fresh random drift for every pulse.
  const spectral = useMemo(
    () =>
      Array.from({ length: 16 }, () => ({
        dx: `${(Math.random() - 0.5) * 240}px`,
        dy: `${-(90 + Math.random() * 170)}px`,
        dur: `${1.3 + Math.random() * 1.1}s`,
        delay: `${Math.random() * 0.55}s`,
      })),
    [pulseId],
  )

  // Drive the spirit board with a fresh phrase sequence.
  function spellPhrases(phrases: string[], pointNo = false) {
    setOuijaPhrases(phrases)
    setOuijaPointNo(pointNo)
    setOuijaVisible(true)
    setSpellId((s) => s + 1)
  }

  // A file was chosen (or dropped) — the board rises, spells the name,
  // then declares it ready.
  function handleFileChosen(name: string) {
    spellPhrases([name, 'READY TO EXHUME'])
  }

  // BEGIN THE RITUAL — light expands; the board traces a creepy phrase.
  function handleSummon() {
    setPulseId((p) => p + 1)
    spellPhrases([pick(CREEPY_PHRASES)])
  }

  // The backend refused — the planchette parks on NO.
  function handleSpiritError() {
    spellPhrases([pick(REFUSAL_PHRASES)], true)
  }

  // 2.5D parallax: feed the normalised pointer position to CSS variables
  // (--mx / --my in −1..1) that every .parallax-* layer reads.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let px = 0
    let py = 0
    const onMove = (e: PointerEvent) => {
      px = (e.clientX / window.innerWidth) * 2 - 1
      py = (e.clientY / window.innerHeight) * 2 - 1
      if (raf) return
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mx', px.toFixed(3))
        document.documentElement.style.setProperty('--py', py.toFixed(3))
        raf = 0
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  function handleUploadSuccess(result: ParseResult) {
    setParseResult(result)
    setParseError(null)
    setModernizationResult(null)
    setStage('ast-ready')
    spellPhrases(['LEGACY DETECTED'])
  }

  function handleModernizeSuccess(result: ModernizationResult) {
    setModernizationResult(result)
    setParseError(null)
    spellPhrases(['MODERNIZATION POSSIBLE'])
  }

  function handleStartOver() {
    setParseResult(null)
    setParseError(null)
    setModernizationResult(null)
    setStage('upload')
    setOuijaVisible(false)
    setOuijaPhrases([])
    setOuijaPointNo(false)
    setSpellId(0)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0d0d0d] text-[#e8e8e8]">
      {/* ── Atmospheric layers (purely decorative, behind everything) ─────── */}
      <div className="vignette pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="fog-layer fog-glow absolute left-1/2 top-[-10rem] h-[42rem] w-[42rem] -translate-x-1/2 rounded-full blur-3xl" />
      </div>

      {/* Subtle deep-crimson + purple-red ambient light */}
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      {/* Ethereal cursor light that follows the mouse */}
      <CursorGlow />
      {/* Delicate webs in the corners and edges — they puff dust on approach */}
      <SpiderWebs disabled={showIntro} />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="relative z-10 border-b border-[#2a2a2a] px-6 py-5">
        <div className="flex items-baseline gap-4">
          <span className="font-blackletter text-3xl tracking-widest candle-flicker text-blood">
            EXHUME
          </span>
          <span className="font-mono text-xs text-[#6b6b6b]">
            Legacy Java Resurrection
          </span>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main className="relative z-10 mx-auto max-w-5xl px-6 py-10">
        {/* Summoning stage — one perfectly centred, symmetrical composition */}
        {stage === 'upload' && (
          <section
            className="relative flex flex-col items-center justify-center px-4 pt-8 text-center"
            style={{
              minHeight: 'calc(100vh - 10rem)',
              paddingBottom: ouijaVisible ? '17rem' : '3rem',
              transition: 'padding-bottom 0.5s ease',
            }}
          >
            {/* Voodoo dolls dangling from the top corners */}
            <div
              className="voodoo-hang pointer-events-none absolute -left-2 top-0 hidden lg:block"
              aria-hidden="true"
            >
              <div className="voodoo-sway">
                <VoodooDoll />
              </div>
            </div>
            <div
              className="voodoo-hang pointer-events-none absolute -right-2 top-0 hidden lg:block"
              aria-hidden="true"
            >
              <div className="voodoo-sway voodoo-sway-r" style={{ animationDelay: '2.4s' }}>
                <VoodooDoll mirror />
              </div>
            </div>

            {/* Title block — always horizontal, always centred */}
            <div className="relative mt-6 w-full max-w-xl">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.5em] text-[#e23b3b] sm:text-xs">
                The Forbidden Archive
              </p>
              <h1
                className="candle-flicker font-blackletter text-7xl leading-none tracking-widest text-[#f3e7da] sm:text-8xl"
                style={{
                  textShadow:
                    '0 0 18px rgba(243,231,218,0.45), 0 0 44px rgba(226,59,59,0.4)',
                }}
              >
                EXHUME
              </h1>
              <h2 className="title-glow mt-5 font-display text-3xl font-black uppercase leading-tight tracking-wide text-[#f3e7da] sm:text-4xl">
                Old Java That Won't Compile.
              </h2>
              <p className="mx-auto mt-4 max-w-md font-body text-sm leading-relaxed text-[#cfc9c2] sm:text-base">
                EXHUME exhales decaying legacy Java — parsing its bones, probing
                its soul, and modernizing what can still be saved. Feed it a
                source file and watch the dead code rise again, refactored for
                the living.
              </p>
            </div>

            {/* Upload controls */}
            <div className="relative mt-8 w-full">
              <Uploader
                onSuccess={handleUploadSuccess}
                onModernizeSuccess={handleModernizeSuccess}
                onFileChosen={handleFileChosen}
                onSummon={handleSummon}
                onError={handleSpiritError}
              />
              {parseError && (
                <div className="mx-auto mt-4 max-w-xl rounded-md border border-[#9b2c2c] bg-[#9b2c2c22] px-4 py-3 text-left">
                  <p className="text-sm text-[#fc8181]">{parseError}</p>
                </div>
              )}
              {modernizationResult && (
                <ModernizationPanel result={modernizationResult} />
              )}
            </div>

            {/* Summon light — expanding ring + rising motes (the seal itself
                lives on the animation page, per the current spec) */}
            {pulseId > 0 && (
              <div key={pulseId} className="summon-fx" aria-hidden="true">
                <span className="summon-wave" />
                <span className="summon-wave summon-wave-2" />
                {spectral.map((p, i) => (
                  <span
                    key={i}
                    className="spectral-mote"
                    style={
                      {
                        '--dx': p.dx,
                        '--dy': p.dy,
                        animationDuration: p.dur,
                        animationDelay: p.delay,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Parsing (loading) stage retained for the existing flow */}
        {stage === 'parsing' && (
          <div className="flex flex-col items-center gap-4 py-20">
            <svg
              className="h-8 w-8 animate-spin text-blood"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <p className="font-display text-sm tracking-widest text-blood candle-flicker">
              Contacting the spirits…
            </p>
          </div>
        )}

        {/* Existing AST ready stage */}
        {stage === 'ast-ready' && parseResult && (
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-lg tracking-widest text-blood candle-flicker">
                Spirit Summoned
              </h2>
              <button
                onClick={handleStartOver}
                className="rounded border border-[#2a2a2a] px-3 py-1 font-mono text-xs text-[#6b6b6b] transition-colors hover:border-blood/40 hover:text-[#e8e8e8]"
              >
                ↩ Start Over
              </button>
            </div>
            <AstSummaryPanel result={parseResult} />
          </section>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-8 pt-4 text-center">
        <div
          className="mb-5 h-px w-full bg-gradient-to-r from-transparent via-[#5c1414] to-transparent"
          aria-hidden="true"
        />
        <p className="font-mono text-xs tracking-wide text-[#6b6b6b]">
          <a
            href="https://github.com/blackitten02/exhume"
            target="_blank"
            rel="noreferrer"
            className="text-[#8a8a8a] transition-colors hover:text-[#e23b3b]"
          >
            github.com/blackitten02/exhume
          </a>
          <span className="mx-2 text-[#a31f1f]">✦</span>
          <span>Built with Kiro</span>
        </p>
      </footer>

      {/* Spirit board — rises from the bottom once a file enters the ritual */}
      <OuijaBoard
        visible={ouijaVisible}
        phrases={ouijaPhrases}
        spellId={spellId}
        pointNo={ouijaPointNo}
        onDismiss={() => setOuijaVisible(false)}
      />

      {/* Horror intro — sits on top, then recedes to reveal the site */}
      {showIntro && <IntroOverlay onDone={() => setShowIntro(false)} />}
    </div>
  )
}
