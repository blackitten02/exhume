import { useState } from 'react'
import type {
  ClassSummary,
  CompilationStatus,
  ConstructorSummary,
  ControlFlowSummary,
  FieldSummary,
  MethodSummary,
  ParseResult,
} from '../api/types'

interface AstSummaryPanelProps {
  result: ParseResult
}

// ── Compilation probe badge (FR-07, AC-08) ────────────────────────────────

const BADGE_CONFIG: Record<
  CompilationStatus,
  { label: string; classes: string }
> = {
  COMPILED: {
    label: 'COMPILED',
    classes: 'bg-[#276749] text-[#e8e8e8] border-[#276749]',
  },
  COMPILED_WITH_WARNINGS: {
    label: 'COMPILED WITH WARNINGS',
    classes: 'bg-[#7a4a18] text-[#c97d2a] border-[#c97d2a66]',
  },
  COMPILE_FAILED: {
    label: 'COMPILE FAILED',
    classes: 'bg-[#9b2c2c22] text-[#fc8181] border-[#9b2c2c]',
  },
  NOT_ATTEMPTED: {
    label: 'NOT ATTEMPTED',
    classes: 'bg-[#1a1a1a] text-[#6b6b6b] border-[#2a2a2a]',
  },
}

function CompilationBadge({ result }: AstSummaryPanelProps) {
  const { status, diagnostics } = result.compilationProbe
  const cfg = BADGE_CONFIG[status]

  return (
    <div className="mb-4">
      <span
        className={`inline-block rounded px-3 py-1 text-xs font-mono tracking-widest border ${cfg.classes}`}
      >
        {cfg.label}
      </span>
      {status === 'COMPILE_FAILED' && diagnostics.length > 0 && (
        <p className="mt-1 text-xs text-[#fc8181] font-mono pl-1 opacity-80">
          {diagnostics[0]}
        </p>
      )}
      {status === 'NOT_ATTEMPTED' && diagnostics.length > 0 && (
        <p className="mt-1 text-xs text-[#6b6b6b] font-mono pl-1 opacity-80">
          {diagnostics[0]}
        </p>
      )}
    </div>
  )
}

// ── Warnings banner ───────────────────────────────────────────────────────

function WarningsBanner({ warnings }: { warnings: string[] }) {
  const [dismissed, setDismissed] = useState(false)
  if (warnings.length === 0 || dismissed) return null

  return (
    <div className="mb-4 rounded-md border border-[#c97d2a66] bg-[#c97d2a0d] px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[#c97d2a] text-xs font-display tracking-wider mb-1">
            Java 1.4 Compatibility Warnings
          </p>
          <ul className="list-disc list-inside space-y-0.5">
            {warnings.map((w, i) => (
              <li key={i} className="text-[#e8e8e8] text-xs font-mono opacity-80">
                {w}
              </li>
            ))}
          </ul>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-[#6b6b6b] hover:text-[#e8e8e8] text-sm leading-none flex-shrink-0"
          aria-label="Dismiss warnings"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

// ── Field row ─────────────────────────────────────────────────────────────

function FieldRow({ field }: { field: FieldSummary }) {
  const modifiers = [
    field.accessModifier || 'package',
    field.isStatic ? 'static' : null,
    field.isFinal ? 'final' : null,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="flex items-baseline gap-2 py-0.5">
      <span className="text-[#6b6b6b] text-xs font-mono w-32 flex-shrink-0">{modifiers}</span>
      <span className="text-[#c97d2a] text-xs font-mono">{field.type}</span>
      <span className="text-[#e8e8e8] text-xs font-mono">{field.name}</span>
    </div>
  )
}

// ── Method row ────────────────────────────────────────────────────────────

function MethodRow({ method }: { method: MethodSummary }) {
  const modifiers = [
    method.accessModifier || 'package',
    method.isStatic ? 'static' : null,
  ]
    .filter(Boolean)
    .join(' ')

  const params = method.parameters
    .map((p) => `${p.type} ${p.name}`)
    .join(', ')

  return (
    <div className="flex items-baseline gap-2 py-0.5">
      <span className="text-[#6b6b6b] text-xs font-mono w-32 flex-shrink-0">{modifiers}</span>
      <span className="text-[#c97d2a] text-xs font-mono">{method.returnType}</span>
      <span className="text-[#e8e8e8] text-xs font-mono">
        {method.name}
        <span className="text-[#6b6b6b]">({params})</span>
      </span>
    </div>
  )
}

// ── Constructor row ───────────────────────────────────────────────────────

function ConstructorRow({
  constructor: ctor,
  className,
}: {
  constructor: ConstructorSummary
  className: string
}) {
  const params = ctor.parameters.map((p) => `${p.type} ${p.name}`).join(', ')
  return (
    <div className="flex items-baseline gap-2 py-0.5">
      <span className="text-[#6b6b6b] text-xs font-mono w-32 flex-shrink-0">
        {ctor.accessModifier || 'package'}
      </span>
      <span className="text-[#e8e8e8] text-xs font-mono">
        {className}
        <span className="text-[#6b6b6b]">({params})</span>
      </span>
    </div>
  )
}

// ── Control flow summary row ──────────────────────────────────────────────

function ControlFlowRow({ cf }: { cf: ControlFlowSummary }) {
  const items: [string, number][] = [
    ['for', cf.forLoops],
    ['while', cf.whileLoops],
    ['do‑while', cf.doWhileLoops],
    ['if', cf.ifStatements],
    ['switch', cf.switchStatements],
    ['try/catch', cf.tryCatchBlocks],
  ]
  return (
    <div className="flex flex-wrap gap-3 pt-1">
      {items.map(([label, count]) => (
        <span key={label} className="text-xs font-mono">
          <span className="text-[#c97d2a]">{label}</span>
          <span className="text-[#6b6b6b]"> ×</span>
          <span className="text-[#e8e8e8]"> {count}</span>
        </span>
      ))}
    </div>
  )
}

// ── Class card ────────────────────────────────────────────────────────────

function ClassCard({ cls }: { cls: ClassSummary }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-5 py-3 text-left hover:bg-[#222222] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-[#6b6b6b] text-xs font-mono">
            {cls.isInterface ? 'interface' : 'class'}
          </span>
          <span className="text-[#e8e8e8] font-display candle-flicker text-sm tracking-wide">
            {cls.name}
          </span>
          {cls.superclass && (
            <span className="text-[#6b6b6b] text-xs font-mono">
              extends <span className="text-[#c97d2a]">{cls.superclass}</span>
            </span>
          )}
          {cls.interfaces.length > 0 && (
            <span className="text-[#6b6b6b] text-xs font-mono">
              implements{' '}
              <span className="text-[#c97d2a]">{cls.interfaces.join(', ')}</span>
            </span>
          )}
        </div>
        <span className="text-[#6b6b6b] text-xs">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-5 pb-4 space-y-4 border-t border-[#2a2a2a]">
          {/* Fields */}
          {cls.fields.length > 0 && (
            <section>
              <h4 className="text-[#c97d2a] text-xs font-display tracking-widest uppercase mt-3 mb-1 opacity-70">
                Fields
              </h4>
              {cls.fields.map((f) => (
                <FieldRow key={f.name} field={f} />
              ))}
            </section>
          )}

          {/* Constructors */}
          {cls.constructors.length > 0 && (
            <section>
              <h4 className="text-[#c97d2a] text-xs font-display tracking-widest uppercase mb-1 opacity-70">
                Constructors
              </h4>
              {cls.constructors.map((c, i) => (
                <ConstructorRow key={i} constructor={c} className={cls.name} />
              ))}
            </section>
          )}

          {/* Methods */}
          {cls.methods.length > 0 && (
            <section>
              <h4 className="text-[#c97d2a] text-xs font-display tracking-widest uppercase mb-1 opacity-70">
                Methods
              </h4>
              {cls.methods.map((m) => (
                <MethodRow key={m.name} method={m} />
              ))}
            </section>
          )}

          {/* Control flow */}
          <section>
            <h4 className="text-[#c97d2a] text-xs font-display tracking-widest uppercase mb-1 opacity-70">
              Control Flow
            </h4>
            <ControlFlowRow cf={cls.controlFlow} />
          </section>
        </div>
      )}
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────

export default function AstSummaryPanel({ result }: AstSummaryPanelProps) {
  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      {/* Warnings banner (dismissible) */}
      <WarningsBanner warnings={result.warnings} />

      {/* Compilation probe badge — always rendered */}
      <CompilationBadge result={result} />

      {/* Class cards */}
      {result.classes.length === 0 ? (
        <p className="text-[#6b6b6b] text-sm text-center py-8">
          No top-level classes or interfaces found.
        </p>
      ) : (
        result.classes.map((cls) => <ClassCard key={cls.name} cls={cls} />)
      )}
    </div>
  )
}
