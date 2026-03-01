import { useEffect, useState } from 'react'
import { readJSON, writeJSON } from '../engine/storage'

/**
 * Small, explainable persistence hook for farmer continuity.
 * - Loads once from localStorage
 * - Writes back on change
 */
export function useLocalStorageState(key, initialValue) {
  const [value, setValue] = useState(() => readJSON(key, initialValue))

  useEffect(() => {
    writeJSON(key, value)
  }, [key, value])

  return [value, setValue]
}

