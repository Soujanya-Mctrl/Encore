const key = 'encore.saved-tracks.v1'

export async function readSavedTrackIds(): Promise<string[]> {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(value) ? value.flatMap((item) => item && typeof item.id === 'string' ? [item.id] : []) : []
  } catch { return [] }
}

export async function writeSavedTrackIds(ids: string[]) {
  try { window.localStorage.setItem(key, JSON.stringify(ids.map((id) => ({ id })))) } catch { /* Keep the current session's library. */ }
}
