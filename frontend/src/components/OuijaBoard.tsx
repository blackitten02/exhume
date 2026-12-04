import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * OuijaBoard — a spirit board that rises from the bottom of the screen.
 * The planchette glides letter by letter, spelling a sequence of phrases
 * (file name → READY TO EXHUME, SUMMONING…, LEGACY DETECTED, …) in a slow,
 * deliberate séance, then rests on GOOD BYE. Every glyph stays horizontal;
 * only the planchette moves.
 */

interface OuijaBoardProps {
  visible: boolean
  /** Phrases spelled in order; the planchette rests on GOOD BYE afterwards. */
  phrases: string[]
  /** Increment to (re)play the spelling sequence. */
  spellId: number
  /** On error, the planchette parks on NO instead of GOOD BYE. */
  pointNo?: boolean
  onDismiss: () => void
}

const ROWS = ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', '1234567890']

/** Gentle symmetric rainbow arc — letters shift vertically only, never rotate. */
function arcY(i: number, n: number): number {
  if (n <= 1) return 0
  const t = (i - (n - 1) / 2) / ((n - 1) / 2)
  return (t * t - 1) * 7
}

export default function OuijaBoard({
  visible,
  phrases,
  spellId,
  pointNo = false,
  onDismiss,
}: OuijaBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const letterRefs = useRef<Record<string, HTMLSpanElement | null>>({})
  const goodbyeRef = useRef<HTMLSpanElement>(null)
  const noRef = useRef<HTMLSpanElement>(null)
  const timers = useRef<number[]>([])
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [revealed, setRevealed] = useState(0)
  const [phraseIndex, setPhraseIndex] = useState(0)

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }

  // Park the planchette at the heart of the board until the first glide.
  useLayoutEffect(() => {
    const board = boardRef.current
    if (board && pos === null) {
      setPos({ x: board.offsetWidth / 2, y: board.offsetHeight * 0.46 })
    }
  }, [pos])

  useEffect(() => {
    if (!visible || phrases.length === 0) return
    clearTimers()
    setRevealed(0)
    setPhraseIndex(0)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const charLines = phrases.map((p) => Array.from(p))

    const glideTo = (el: Element | null) => {
      const board = boardRef.current
      if (!el || !board) return
      const b = board.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      setPos({ x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top })
    }

    // Reduced motion: reveal the final phrase instantly, no séance.
    if (reduce) {
      const last = charLines[charLines.length - 1]
      setPhraseIndex(charLines.length - 1)
      setRevealed(last.length)
      glideTo(pointNo ? noRef.current : goodbyeRef.current)
      return clearTimers
    }

    let pi = 0
    let ci = 0

    // After the last letter: park on NO (error) or glide to GOOD BYE.
    const restAtEnd = () => {
      timers.current.push(
        window.setTimeout(
          () => glideTo(pointNo ? noRef.current : goodbyeRef.current),
          320,
        ),
      )
    }

    const step = () => {
      if (pi >= phrases.length) {
        restAtEnd()
        return
      }
      const chars = charLines[pi]
      if (ci >= chars.length) {
        // Phrase complete — pause, then wipe and spell the next one.
        timers.current.push(
          window.setTimeout(() => {
            pi += 1
            if (pi >= phrases.length) {
              restAtEnd()
              return
            }
            ci = 0
            setPhraseIndex(pi)
            setRevealed(0)
            step()
          }, 950),
        )
        return
      }
      const target = letterRefs.current[chars[ci].toUpperCase()] ?? null
      glideTo(target)
      timers.current.push(
        window.setTimeout(
          () => {
            setRevealed((r) => r + 1)
            ci += 1
            step()
          },
          target ? 700 : 360, // hold on each letter; brief pause on spaces, "…"
        ),
      )
    }

    timers.current.push(window.setTimeout(step, 520))
    return clearTimers
  }, [visible, spellId, phrases, pointNo])

  const current = phrases[phraseIndex] ?? ''
  const shown = revealed > 0 ? current.slice(0, revealed) : null

  return (
    <div className={`ouija-wrap ${visible ? 'is-visible' : ''}`} aria-hidden={!visible}>
      <div ref={boardRef} className="ouija-board">
        <button
          type="button"
          onClick={onDismiss}
          className="ouija-dismiss"
          aria-label="Dismiss the spirit board"
        >
          ✕
        </button>
        <span className="ouija-corner ouija-corner-l" aria-hidden="true">
          ☉
        </span>
        <span className="ouija-corner ouija-corner-r" aria-hidden="true">
          ☽
        </span>

        {/* The phrase materialises here as the planchette touches each letter */}
        <p className="ouija-spelled" aria-live="polite">
          {shown ?? <span className="ouija-placeholder">· · ·</span>}
        </p>

        <div className="ouija-rows" aria-hidden="true">
          {ROWS.map((row, ri) => (
            <div className="ouija-row" key={ri}>
              {Array.from(row).map((ch, i) => (
                <span
                  key={`${ch}-${i}`}
                  ref={(el) => {
                    letterRefs.current[ch] = el
                  }}
                  className="ouija-letter"
                  style={{ transform: `translateY(${arcY(i, row.length)}px)` }}
                >
                  {ch}
                </span>
              ))}
            </div>
          ))}
          <div className="ouija-row ouija-row-words">
            <span className="ouija-word">YES</span>
            <span ref={noRef} className="ouija-word">
              NO
            </span>
          </div>
          <div className="ouija-goodbye">
            <span ref={goodbyeRef} className="ouija-word ouija-goodbye-word">
              GOOD BYE
            </span>
          </div>
        </div>

        {/* The planchette — glides to each letter, tip first */}
        <div
          className="planchette"
          style={{
            transform: pos
              ? `translate(${pos.x}px, ${pos.y}px) translate(-50%, -4px)`
              : 'translate(-9999px, -9999px)',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 44 52" className="h-full w-full">
            <path
              d="M22 3 C 30 16, 40 26, 40 34 A 18 17 0 1 1 4 34 C 4 26, 14 16, 22 3 Z"
              fill="rgba(8,4,4,0.94)"
              stroke="#e23b3b"
              strokeWidth="2"
            />
            <circle cx="22" cy="35" r="7.5" fill="none" stroke="#e23b3b" strokeWidth="1.4" opacity="0.85" />
            <circle cx="22" cy="35" r="2.6" fill="#ff5c5c" />
          </svg>
        </div>
      </div>
    </div>
  )
}
