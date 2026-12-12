import { useCallback, useState } from 'react'

const STORAGE_KEY = 'cinevault:liked-movies'

function readLiked(): Set<number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return new Set(raw ? (JSON.parse(raw) as number[]) : [])
  } catch {
    return new Set()
  }
}

export function useLikedMovies() {
  const [liked, setLiked] = useState<Set<number>>(readLiked)

  const toggle = useCallback((movieId: number, value?: boolean) => {
    setLiked((current) => {
      const next = new Set(current)
      const shouldLike = value ?? !next.has(movieId)
      if (shouldLike) next.add(movieId)
      else next.delete(movieId)
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
      return next
    })
  }, [])

  return { liked, toggle }
}
