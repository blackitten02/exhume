import { useEffect, useRef, useState } from 'react'

/**
 * CursorGlow — a soft ethereal red-white light that trails the mouse.
 * Rendered as one fixed radial-gradient div (mix-blend screen) whose
 * position is updated in a requestAnimationFrame loop. Disabled for
 * touch-only devices and for users who prefer reduced motion.
 */
export default function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || calm) return

    setEnabled(true)
    let raf = 0
    let x = -600
    let y = -600

    const onMove = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      if (raf) return
      raf = requestAnimationFrame(() => {
        if (ref.current) {
          ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
        }
        raf = 0
      })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  if (!enabled) return null
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />
}
