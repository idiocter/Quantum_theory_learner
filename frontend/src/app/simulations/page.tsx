'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import {
  TOPICS,
  CATEGORY_META,
  CATEGORY_ORDER,
  type Difficulty,
  type Topic,
} from '@/data/topics'

const DIFF_LABEL: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

// Flatten topics in chapter order so the serial numbering runs 01..N across
// the whole walkthrough while still grouping under category headings.
const ORDERED: { topic: Topic; index: number }[] = CATEGORY_ORDER.flatMap((cat) =>
  TOPICS.filter((t) => t.category === cat)
).map((topic, i) => ({ topic, index: i }))

function TopicRow({
  topic,
  index,
  isOpen,
  onToggle,
  onSimulate,
}: {
  topic: Topic
  index: number
  isOpen: boolean
  onToggle: () => void
  onSimulate: () => void
}) {
  return (
    <div
      className={cn(
        'card-quantum overflow-hidden transition-all duration-300',
        isOpen ? 'shadow-quantum-glow border-quantum-500/40' : 'border-white/5'
      )}
    >
      <div className="flex items-center gap-3 p-5">
        <button
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex items-center gap-4 flex-1 min-w-0 text-left transition-colors hover:opacity-90"
        >
          <span
            className={cn(
              'flex items-center justify-center w-9 h-9 rounded-full font-mono text-sm shrink-0 border transition-colors',
              isOpen
                ? 'border-quantum-500/50 bg-quantum-500/10 text-quantum-300'
                : 'border-white/10 text-slate-500'
            )}
          >
            {String(index + 1).padStart(2, '0')}
          </span>

          <span
            className={cn(
              'text-2xl font-mono shrink-0 transition-colors',
              isOpen ? 'text-quantum-400' : 'text-slate-600'
            )}
          >
            {topic.icon}
          </span>

          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-2 flex-wrap">
              <span className="text-base font-semibold text-white">{topic.label}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded badge-${topic.difficulty}`}>
                {DIFF_LABEL[topic.difficulty]}
              </span>
            </span>
            <span className="block text-xs text-slate-500 mt-0.5">{topic.tagline}</span>
          </span>
        </button>

        {/* Explicit call-to-action so every topic's live simulation is one click
            away — opens the panel and scrolls straight to the animation. */}
        <button
          onClick={onSimulate}
          className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-quantum-500/30 text-quantum-300 hover:bg-quantum-500/10 hover:border-quantum-500/50 transition-colors"
          aria-label={`Open the ${topic.label} simulation`}
        >
          <span aria-hidden>▶</span>
          <span className="hidden sm:inline">Simulate</span>
        </button>

        <button
          onClick={onToggle}
          aria-label={isOpen ? 'Collapse' : 'Expand'}
          className={cn(
            'shrink-0 text-slate-500 transition-transform duration-300 hover:text-slate-300',
            isOpen && 'rotate-180'
          )}
        >
          ▾
        </button>
      </div>

      {isOpen && (
        <div className="px-5 pb-6 border-t border-white/5">
          {topic.equation && (
            <div className="pt-4">
              <code className="inline-block text-sm font-mono text-quantum-300 bg-quantum-500/5 border border-quantum-500/20 rounded-lg px-3 py-1.5">
                {topic.equation}
              </code>
            </div>
          )}

          <div className="grid md:grid-cols-[1.1fr_1fr] gap-6 pt-5">
            <div className="space-y-3">
              {topic.explanation.map((para, p) => (
                <p key={p} className="text-sm text-slate-300 leading-relaxed">
                  {para}
                </p>
              ))}
            </div>
            <div>
              <h3 className="text-[11px] font-mono uppercase tracking-widest text-slate-500 mb-3">
                Key ideas
              </h3>
              <ul className="space-y-2">
                {topic.keyPoints.map((point, k) => (
                  <li key={k} className="flex gap-2 text-sm text-slate-400">
                    <span className="text-quantum-400 shrink-0">▸</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div id={`sim-${topic.id}`} className="mt-6 scroll-mt-24">
            <div className="flex items-center gap-2 mb-3">
              <span className="h-px flex-1 bg-white/5" />
              <span className="text-[11px] font-mono uppercase tracking-widest text-quantum-400">
                Live animation
              </span>
              <span className="h-px flex-1 bg-white/5" />
            </div>

            {/* "How to read this" caption + the live equation, so learners know
                what the animation shows before they watch it. */}
            {(topic.simNote || topic.equation) && (
              <div className="mb-4 rounded-lg border border-quantum-500/15 bg-quantum-500/[0.04] px-4 py-3">
                {topic.equation && (
                  <code className="inline-block mb-2 text-xs font-mono text-quantum-300 bg-void-950/50 border border-quantum-500/20 rounded px-2 py-1">
                    {topic.equation}
                  </code>
                )}
                {topic.simNote && (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <span className="text-quantum-300 font-semibold">How to read this — </span>
                    {topic.simNote}
                  </p>
                )}
              </div>
            )}

            {topic.render()}
          </div>
        </div>
      )}
    </div>
  )
}

export default function SimulationsPage() {
  // Serial walkthrough: one topic expanded at a time. First topic open by default.
  const [openId, setOpenId] = useState<string | null>(ORDERED[0]?.topic.id ?? null)

  // "Simulate" CTA: open the topic (if needed) and scroll its animation into
  // view. Double rAF waits for the panel to mount before scrolling.
  const handleSimulate = (id: string) => {
    setOpenId(id)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.getElementById(`sim-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    )
  }

  const chapters = CATEGORY_ORDER.filter((cat) => ORDERED.some(({ topic }) => topic.category === cat))

  const jumpTo = (cat: string) =>
    document.getElementById(`chapter-${cat}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Quantum Simulations</h1>
        <p className="text-sm text-slate-500">
          A guided tour of {ORDERED.length} topics across {chapters.length} chapters. Click any topic
          to reveal its explanation, key equation, and a live, interactive animation.
        </p>
      </div>

      {/* Chapter jump-links — reach any chapter (incl. Black Holes) in one click. */}
      <nav className="sticky top-16 z-20 -mx-6 px-6 py-3 mb-8 bg-void-950/80 backdrop-blur-md border-y border-white/5 flex flex-wrap gap-2">
        {chapters.map((cat) => (
          <button
            key={cat}
            onClick={() => jumpTo(cat)}
            className="text-xs font-medium px-3 py-1.5 rounded-full border border-quantum-500/25 text-quantum-300 hover:bg-quantum-500/10 hover:border-quantum-500/50 transition-colors"
          >
            {CATEGORY_META[cat].label}
          </button>
        ))}
      </nav>

      <div className="space-y-10">
        {CATEGORY_ORDER.map((cat) => {
          const rows = ORDERED.filter(({ topic }) => topic.category === cat)
          if (rows.length === 0) return null
          const meta = CATEGORY_META[cat]
          return (
            <section key={cat} id={`chapter-${cat}`} className="scroll-mt-32">
              <div className="mb-4">
                <h2 className="text-xs font-mono uppercase tracking-widest text-quantum-400">
                  {meta.label}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{meta.blurb}</p>
              </div>
              <ol className="space-y-4">
                {rows.map(({ topic, index }) => (
                  <li key={topic.id}>
                    <TopicRow
                      topic={topic}
                      index={index}
                      isOpen={openId === topic.id}
                      onToggle={() => setOpenId(openId === topic.id ? null : topic.id)}
                      onSimulate={() => handleSimulate(topic.id)}
                    />
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
      </div>
    </div>
  )
}
