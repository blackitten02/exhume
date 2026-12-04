import type {
  CompilationProbe,
  ModernizationResult,
} from '../api/types'

interface ModernizationPanelProps {
  result: ModernizationResult
}

function CompilationStatusBadge({
  probe,
  version,
}: {
  probe: CompilationProbe
  version: string
}) {
  const compiled =
    probe.status === 'COMPILED' || probe.status === 'COMPILED_WITH_WARNINGS'
  const failed = probe.status === 'COMPILE_FAILED'

  const label = compiled
    ? 'Crossed over'
    : failed
      ? 'Still haunted'
      : 'Not attempted'

  const classes = compiled
    ? 'border-[#276749] bg-[#27674933] text-[#8fd6ad]'
    : failed
      ? 'border-[#9b2c2c] bg-[#9b2c2c22] text-[#fc8181]'
      : 'border-[#2a2a2a] bg-[#1a1a1a] text-[#6b6b6b]'

  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[#6b6b6b] text-xs font-mono">{version}</span>
        <span className={`inline-block rounded border px-3 py-1 text-xs font-mono tracking-widest ${classes}`}>
          {label}
        </span>
        <span className="text-[#6b6b6b] text-[10px] font-mono">
          {probe.status.replaceAll('_', ' ')}
        </span>
      </div>
      {probe.diagnostics.length > 0 && (
        <ul className="mt-2 space-y-1">
          {probe.diagnostics.map((diagnostic, index) => (
            <li key={`${index}-${diagnostic}`} className="break-words text-xs font-mono text-[#fc8181] opacity-90">
              {diagnostic}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SourcePanel({
  title,
  source,
  probe,
}: {
  title: string
  source: string
  probe: CompilationProbe
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#1a1a1a]">
      <div className="border-b border-[#2a2a2a] px-4 py-3">
        <h3 className="mb-2 font-display text-xs tracking-widest text-[#a31f1f]">
          {title}
        </h3>
        <CompilationStatusBadge probe={probe} version={title} />
      </div>
      <pre className="max-h-[32rem] overflow-auto p-4 text-xs leading-5 font-mono text-[#e8e8e8]">
        <code>{source}</code>
      </pre>
    </section>
  )
}

export default function ModernizationPanel({ result }: ModernizationPanelProps) {
  return (
    <section className="mt-10 space-y-6">
      <div>
        <h2 className="font-display text-lg tracking-widest text-[#a31f1f] candle-flicker">
          The Resurrection Report
        </h2>
        <p className="mt-2 text-xs font-mono text-[#6b6b6b]">
          Compilation is checked for each version. This does not prove behavioural equivalence.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SourcePanel
          title="Original Source"
          source={result.originalSource}
          probe={result.originalCompilationProbe}
        />
        <SourcePanel
          title="Modernized Source"
          source={result.modernizedSource}
          probe={result.modernizedCompilationProbe}
        />
      </div>

      <section className="rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] p-5">
        <h3 className="mb-3 font-display text-sm tracking-widest text-[#a31f1f]">
          Applied Changes ({result.changes.length})
        </h3>
        {result.changes.length === 0 ? (
          <p className="text-xs font-mono text-[#6b6b6b]">
            No modernization changes were applied.
          </p>
        ) : (
          <ul className="space-y-3">
            {result.changes.map((change, index) => (
              <li key={`${change.type}-${change.location}-${index}`} className="border-l-2 border-[#276749] pl-3">
                <p className="text-sm text-[#e8e8e8]">{change.description}</p>
                <p className="mt-1 text-[11px] font-mono text-[#6b6b6b]">
                  {change.type} · {change.location}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] p-5">
        <h3 className="mb-3 font-display text-sm tracking-widest text-[#a31f1f]">
          Skipped Changes ({result.skippedChanges.length})
        </h3>
        {result.skippedChanges.length === 0 ? (
          <p className="text-xs font-mono text-[#6b6b6b]">
            No modernization changes were skipped.
          </p>
        ) : (
          <ul className="space-y-3">
            {result.skippedChanges.map((change, index) => (
              <li key={`${change.type}-${change.location}-${index}`} className="border-l-2 border-[#9b2c2c] pl-3">
                <p className="text-sm text-[#e8e8e8]">{change.description}</p>
                <p className="mt-1 text-[11px] font-mono text-[#6b6b6b]">
                  {change.type} · {change.location}
                </p>
                <p className="mt-1 text-xs text-[#fc8181]">
                  Reason: {change.reason}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
