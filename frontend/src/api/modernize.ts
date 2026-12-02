import { API_BASE_URL } from './client'
import type { ErrorResponse, ModernizationResult } from './types'

export async function modernizeFile(file: File): Promise<ModernizationResult> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/api/v1/modernize`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as ErrorResponse | null
    throw new Error(
      error?.message ?? `Modernization failed with HTTP ${response.status}.`,
    )
  }

  return (await response.json()) as ModernizationResult
}
