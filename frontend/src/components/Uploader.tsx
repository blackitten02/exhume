import { useRef, useState } from 'react'
import type { ErrorResponse, ParseResult } from '../api/types'

interface UploaderProps {
  onSuccess: (result: ParseResult) => void
}

export default function Uploader({ onSuccess }: UploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedFile) return

    setIsLoading(true)
    setErrorMessage(null)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const response = await fetch('http://localhost:8080/api/v1/ingest', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const result: ParseResult = await response.json()
        onSuccess(result)
      } else {
        const err: ErrorResponse = await response.json()
        setErrorMessage(err.message ?? 'An unknown error occurred.')
      }
    } catch {
      setErrorMessage(
        'Could not reach the backend. Make sure the server is running on port 8080.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-xl mx-auto">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
              <p className="text-[#6b6b6b] text-sm">Drop a <span className="text-[#e8e8e8]">.java</span> file here</p>
              <p className="text-[#6b6b6b] text-xs mt-1">or click to browse</p>
            </div>
          )}
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="rounded-md border border-[#c97d2a66] bg-[#c97d2a11] px-4 py-3">
            <p className="text-[#c97d2a] text-sm">{errorMessage}</p>
            <p className="text-[#6b6b6b] text-xs mt-1">Fix the issue above and try again.</p>
          </div>
        )}

        {/* Submit */}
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
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg
                className="animate-spin h-4 w-4 text-[#c97d2a]"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12" cy="12" r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                />
              </svg>
              Contacting the spirits…
            </span>
          ) : (
            'Summon'
          )}
        </button>
      </form>
    </div>
  )
}
