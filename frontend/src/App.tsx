import { useState } from 'react'
import type { ModernizationResult, ParseResult } from './api/types'
import AstSummaryPanel from './components/AstSummaryPanel'
import ModernizationPanel from './components/ModernizationPanel'
import Uploader from './components/Uploader'

type Stage = 'upload' | 'parsing' | 'ast-ready'

export default function App() {
  const [stage, setStage] = useState<Stage>('upload')
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)
  const [modernizationResult, setModernizationResult] =
    useState<ModernizationResult | null>(null)

  function handleUploadSuccess(result: ParseResult) {
    setParseResult(result)
    setParseError(null)
    setModernizationResult(null)
    setStage('ast-ready')
  }

  function handleModernizeSuccess(result: ModernizationResult) {
    setModernizationResult(result)
    setParseError(null)
  }

  function handleStartOver() {
    setParseResult(null)
    setParseError(null)
    setModernizationResult(null)
    setStage('upload')
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-[#e8e8e8]">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="border-b border-[#2a2a2a] px-6 py-5">
        <div className="max-w-3xl mx-auto flex items-baseline gap-4">
          <h1 className="font-display text-2xl tracking-widest candle-flicker text-[#c97d2a]">
            EXHUME
          </h1>
          <span className="text-[#6b6b6b] text-xs font-mono">
            Legacy Java Resurrection
          </span>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Upload and modernization stage */}
        {stage === 'upload' && (
          <section>
            <h2 className="font-display text-lg tracking-widest text-[#c97d2a] mb-2 candle-flicker">
              Summoning the Spirit
            </h2>
            <p className="text-[#6b6b6b] text-xs font-mono mb-6">
              Upload a legacy Java source file to inspect it or attempt a conservative modernization.
            </p>
            <Uploader
              onSuccess={handleUploadSuccess}
              onModernizeSuccess={handleModernizeSuccess}
            />
            {parseError && (
              <div className="mt-4 rounded-md border border-[#9b2c2c] bg-[#9b2c2c22] px-4 py-3">
                <p className="text-[#fc8181] text-sm">{parseError}</p>
              </div>
            )}
            {modernizationResult && (
              <ModernizationPanel result={modernizationResult} />
            )}
          </section>
        )}

        {/* Parsing (loading) stage retained for the existing flow */}
        {stage === 'parsing' && (
          <div className="flex flex-col items-center gap-4 py-20">
            <svg
              className="animate-spin h-8 w-8 text-[#c97d2a]"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <p className="text-[#c97d2a] font-display tracking-widest text-sm candle-flicker">
              Contacting the spirits…
            </p>
          </div>
        )}

        {/* Existing AST ready stage */}
        {stage === 'ast-ready' && parseResult && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-lg tracking-widest text-[#c97d2a] candle-flicker">
                Spirit Summoned
              </h2>
              <button
                onClick={handleStartOver}
                className="text-xs font-mono text-[#6b6b6b] hover:text-[#e8e8e8] border border-[#2a2a2a] hover:border-[#c97d2a66] rounded px-3 py-1 transition-colors"
              >
                ↩ Start Over
              </button>
            </div>
            <AstSummaryPanel result={parseResult} />
          </section>
        )}
      </main>
    </div>
  )
}
