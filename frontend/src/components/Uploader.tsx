import { useRef, useState } from 'react'
import { API_BASE_URL } from '../api/client'
import { modernizeFile } from '../api/modernize'
import type { ErrorResponse, ModernizationResult, ParseResult } from '../api/types'

interface UploaderProps {
  onSuccess: (result: ParseResult) => void
  onModernizeSuccess: (result: ModernizationResult) => void
}

type UploadAction = 'ingest' | 'modernize'

export default function Uploader({
  onSuccess,
  onModernizeSuccess,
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
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not reach the backend. Make sure the server is running.',
      )
    } finally {
      setLoadingAction(null)
    }
  }

  function handleIngestSubmit(e: React.FormEvent) {
    e.preventDefault()
    void submitFile('ingest')
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-xl mx-auto">
      <form onSubmit={handleIngestSubmit} className="flex flex-col gap-4">
        {/* Drop zone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            'relative cursor-pointer rounded-lg border-2 border-dashed p-10 text-center transition-colors',
            isDragging
              ? 'border-[#c97d2a] bg-[#c97d2a11]'
              : 'border-[#2a2a2a] hover:border-[#c97d2a66]',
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
              <p className="text-[#c97d2a] text-sm font-mono">{selectedFile.name}</p>
              <p className="text-[#6b6b6b] text-xs mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB — click or drop to change
              </p>
            </div>
          ) : (
            <div>
              <p className="text-[#6b6b6b] text-sm">
                Drop a <span className="text-[#e8e8e8]">.java</span> file here
              </p>
              <p className="text-[#6b6b6b] text-xs mt-1">or click to browse</p>
            </div>
          )}
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="rounded-md border border-[#c97d2a66] bg-[#c97d2a11] px-4 py-3">
            <p className="text-[#c97d2a] text-sm">{errorMessage}</p>
            <p className="text-[#6b6b6b] text-xs mt-1">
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
              'rounded-md px-6 py-3 text-sm font-display tracking-widest transition-all',
              selectedFile && !isLoading
                ? 'bg-[#c97d2a] text-[#0d0d0d] hover:bg-[#e8912f] cursor-pointer'
                : 'bg-[#2a2a2a] text-[#6b6b6b] cursor-not-allowed',
            ].join(' ')}
          >
            {loadingAction === 'ingest' ? 'Summoning…' : 'Summon'}
          </button>

          <button
            type="button"
            onClick={() => void submitFile('modernize')}
            disabled={!selectedFile || isLoading}
            className={[
              'rounded-md border px-6 py-3 text-sm font-display tracking-widest transition-all',
              selectedFile && !isLoading
                ? 'border-[#c97d2a] text-[#c97d2a] hover:bg-[#c97d2a1a] cursor-pointer'
                : 'border-[#2a2a2a] text-[#6b6b6b] cursor-not-allowed',
            ].join(' ')}
          >
            {loadingAction === 'modernize' ? 'Exhuming…' : 'Modernize'}
          </button>
        </div>
      </form>
    </div>
  )
}
