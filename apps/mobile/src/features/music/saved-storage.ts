import { createMMKV } from 'react-native-mmkv'

const storage = createMMKV({ id: 'encore-listening-library' })
const key = 'saved-track-ids-v1'

export async function readSavedTrackIds(): Promise<string[]> {
  try {
    const value = storage.getString(key)
    const parsed: unknown = value ? JSON.parse(value) : []
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch { return [] }
}

export async function writeSavedTrackIds(ids: string[]) {
  try { storage.set(key, JSON.stringify(ids)) } catch { /* Keep the current session's library. */ }
}
