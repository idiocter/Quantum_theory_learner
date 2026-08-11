'use client'
import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { Track } from '@/types'

/**
 * Curriculum switcher shared by every browsing surface (concepts, quizzes,
 * formulas, graph, course).
 *
 * The selection lives in `?track=` rather than component state so a filtered
 * view is linkable and survives a refresh. `null` is the "both" option; pages
 * that must always pick a side (the course overview) pass `allowAll={false}`.
 */

export const TRACK_LABELS: Record<Track, string> = {
  'quantum-physics': 'Quantum Science',
  'quantum-computing': 'Quantum Computing',
}

const ORDER: Track[] = ['quantum-physics', 'quantum-computing']

/** Read a validated track off the query string. Unknown values fall back. */
export function useTrackParam(fallback: Track | null = null): Track | null {
  const raw = useSearchParams().get('track')
  return raw === 'quantum-physics' || raw === 'quantum-computing' ? raw : fallback
}

export function TrackTabs({
  active,
  allowAll = true,
  className,
}: {
  active: Track | null
  allowAll?: boolean
  className?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  // Preserve every other filter on the page (search, difficulty, page) and only
  // swap the track, so switching curriculum does not silently reset the view.
  const go = useCallback(
    (t: Track | null) => {
      const next = new URLSearchParams(params.toString())
      if (t) next.set('track', t)
      else next.delete('track')
      next.delete('page') // a track change invalidates the current page number
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router]
  )

  const options: (Track | null)[] = allowAll ? [null, ...ORDER] : ORDER

  return (
    <div className={`flex gap-2 flex-wrap ${className ?? ''}`} role="tablist" aria-label="Curriculum">
      {options.map((t) => {
        const selected = t === active
        return (
          <button
            key={t ?? 'all'}
            role="tab"
            aria-selected={selected}
            onClick={() => go(t)}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all duration-200 border ${
              selected
                ? 'border-quantum-500/50 bg-quantum-500/10 text-quantum-300'
                : 'border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300'
            }`}
          >
            {t ? TRACK_LABELS[t] : 'All'}
          </button>
        )
      })}
    </div>
  )
}
