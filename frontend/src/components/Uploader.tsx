import { useRef, useState } from 'react'
import { API_BASE_URL } from '../api/client'
import { modernizeFile } from '../api/modernize'
import type { ErrorResponse, ModernizationResult, ParseResult } from '../api/types'

interface UploaderProps {
  onSuccess: (result: ParseResult) => void
  onModernizeSuccess: (result: ModernizationResult) => void
  /** Fires when the user picks/drops a file — starts the Ouija reveal. */
  onFileChosen?: (name: string) => void
  /** Fires the moment BEGIN THE RITUAL is pressed. */
  onSummon?: () => void
  /** Fires when the backend refuses — planchette parks on NO. */
  onError?: () => void
}

type UploadAction = 'ingest' | 'modernize'

export default function Uploader({
  onSuccess,
  onModernizeSuccess,
  onFileChosen,
  onSummon,
  onError,
}: UploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [loadingAction, setLoadingAction] = useState<UploadAction | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isLoading = loadingAction !== null

  // ── File selection ───────────────────────────────────────────────────────

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setSelectedFile(file)
    setErrorMessage(null)
    if (file) onFileChosen?.(file.name)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave() {
    setIsDragging(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0] ?? null
    if (file) {
      setSelectedFile(file)
      setErrorMessage(null)
      onFileChosen?.(file.name)
    }
  }

  // ── Submit ───────────────────────────────────────────────────────────────

  async function submitFile(action: UploadAction) {
    if (!selectedFile) return

    setLoadingAction(action)
    setErrorMessage(null)

    try {
      if (action === 'modernize') {
        const result = await modernizeFile(selectedFile)
        onModernizeSuccess(result)
        return
      }

      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch(`${API_BASE_URL}/api/v1/ingest`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const result: ParseResult = await response.json()
        onSuccess(result)
      } else {
        const err = (await response.json().catch(() => null)) as ErrorResponse | null
        setErrorMessage(err?.message ?? 'An unknown error occurred.')
        onError?.()
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not reach the backend. Make sure the server is running.',
      )
      onError?.()
    } finally {
      setLoadingAction(null)
    }
  }

  function handleIngestSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSummon?.()
    void submitFile('ingest')
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-xl mx-auto rounded-xl border border-[#3d2222] bg-[#110c0c]/95 px-5 pt-5 pb-5 shadow-[0_0_50px_rgba(163,31,31,0.14)]">
      <form onSubmit={handleIngestSubmit} className="flex flex-col gap-4">
        {/* Drop zone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            'relative cursor-pointer rounded-lg border-2 border-dashed p-10 text-center transition-all duration-300',
            'bg-[#0e0a0a] shadow-[inset_0_0_26px_rgba(163,31,31,0.08)]',
            isDragging
              ? 'border-[#ff4d4d] bg-[#1e1010] shadow-[0_0_28px_rgba(255,77,77,0.28),inset_0_0_30px_rgba(163,31,31,0.14)]'
              : 'border-[#5e3030] hover:border-[#a31f1f] hover:bg-[#140d0d]',
          ].join(' ')}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".java"
            className="hidden"
            onChange={handleFileChange}
          />

          {selectedFile ? (
            <div>
              <p className="text-[#ff6b6b] text-sm font-mono">{selectedFile.name}</p>
              <p className="text-[#9a9188] text-xs mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB — click or drop to change
              </p>
            </div>
          ) : (
            <div>
              <p className="text-[#e9e1d7] text-sm font-semibold uppercase tracking-widest [text-shadow:0_0_10px_rgba(255,92,92,0.3)]">
                Drop a <span className="text-[#ff6b6b]">Java</span> file here
              </p>
              <p className="text-[#9c938b] text-xs mt-1.5">or click to browse</p>
            </div>
          )}
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="rounded-md border border-[#a31f1f66] bg-[#a31f1f1a] px-4 py-3">
            <p className="text-[#ff5c5c] text-sm">{errorMessage}</p>
            <p className="text-[#9c938b] text-xs mt-1">
              Fix the issue above and try again.
            </p>
          </div>
        )}

        {/* Existing ingest action and new modernization action */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="submit"
            disabled={!selectedFile || isLoading}
            className={[
              'rounded-md whitespace-nowrap px-6 py-3 text-sm font-display tracking-widest transition-all',
              selectedFile && !isLoading
                ? 'summon-btn cursor-pointer'
                : 'bg-[#1f1616] border border-[#3a2a2a] text-[#9c918a] cursor-not-allowed',
            ].join(' ')}
          >
            {loadingAction === 'ingest' ? 'SUMMONING…' : 'BEGIN THE RITUAL'}
          </button>

          <button
            type="button"
            onClick={() => void submitFile('modernize')}
            disabled={!selectedFile || isLoading}
            className={[
              'rounded-md border px-6 py-3 text-sm font-display tracking-widest transition-all',
              selectedFile && !isLoading
                ? 'border-[#a31f1f] text-[#ff6b6b] bg-[#a31f1f14] shadow-[0_0_16px_rgba(163,31,31,0.28)] hover:bg-[#a31f1f26] cursor-pointer'
                : 'border-[#3d2626] text-[#7a6f6f] cursor-not-allowed',
            ].join(' ')}
          >
            {loadingAction === 'modernize' ? 'Exhuming…' : 'Modernize'}
          </button>
        </div>
      </form>
    </div>
  )
}
