'use client'
import { useState, useEffect, useRef, useCallback, useMemo, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import AuthGuard from '@/components/auth/AuthGuard'
import { aiApi } from '@/lib/api/ai'
import { useAllConcepts, useBranches } from '@/lib/hooks/useConcepts'
import { useConceptsStore } from '@/lib/store/concepts'
import GuidedRoadmap, { type RoadmapDomain } from '@/components/tutor/GuidedRoadmap'
import { relativeTime, cn } from '@/lib/utils'
import type { Conversation, Message, Concept } from '@/types'

const POLL_INTERVAL = 1500
const MAX_POLLS = 40 // 60s timeout

// Guided mode segregates topics into two independent learning domains.
const GUIDED_TRACKS = [
  { id: 'quantum-physics', label: 'Quantum Physics' },
  { id: 'quantum-computing', label: 'Quantum Computing' },
] as const

// The tutor answers in fixed sections. Older/stored replies label them with a
// bold run (`**In depth** — …`) on a single line; when sections are separated
// by single newlines, Markdown folds them all into one paragraph. Promote those
// labels to real `### ` headings (with blank lines) so every reply renders as
// distinct blocks regardless of how the model spaced them.
const SECTION_HEADERS = ['In simple terms', 'In depth', 'Derivation', 'Example', 'Basics referenced']
const SECTION_HEADER_RE = new RegExp(
  `^[ \\t]*\\*\\*(${SECTION_HEADERS.join('|')})\\*\\*[ \\t]*[—–:-]?[ \\t]*`,
  'gm'
)

function normalizeMarkdown(src: string): string {
  return src.replace(/\r\n/g, '\n').replace(SECTION_HEADER_RE, '\n\n### $1\n\n')
}

// Renders an assistant message as Markdown with inline/display LaTeX math.
//
// The content the tutor returns is Markdown (headings, bold, lists, code
// fences, tables) sprinkled with `$…$` / `$$…$$` math. We render both so the
// message reads as structured prose instead of a raw wall of text:
//   1. normalize section labels into real headings,
//   2. stash fenced code so `$` inside it is never treated as math,
//   3. pull math out into placeholders (Markdown must not mangle `_`, `\`, …),
//   4. let `marked` turn the Markdown into HTML,
//   5. swap the placeholders back for KaTeX-rendered math.
function KatexMessage({ content }: { content: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    let cancelled = false

    Promise.all([import('katex'), import('marked')]).then(([katexMod, markedMod]) => {
      if (cancelled || !ref.current) return
      const katex = katexMod.default
      const { marked } = markedMod

      const math: { tex: string; display: boolean }[] = []
      const stash = (tex: string, display: boolean) =>
        `%%MATH${math.push({ tex: tex.trim(), display }) - 1}%%`

      // Protect fenced code blocks from math extraction, restore them after.
      const code: string[] = []
      let src = normalizeMarkdown(content).replace(/```[\s\S]*?```/g, (m) => `%%CODE${code.push(m) - 1}%%`)

      src = src
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => stash(tex, true))
        .replace(/\$([^$\n]+?)\$/g, (_, tex) => stash(tex, false))
        .replace(/%%CODE(\d+)%%/g, (_, i) => code[+i])

      // `breaks: true` keeps single newlines as line breaks so nothing that the
      // model left on its own line silently collapses into the previous one.
      let html = marked.parse(src, { async: false, gfm: true, breaks: true }) as string

      const renderMath = (i: number) => {
        const { tex, display } = math[i]
        try {
          return katex.renderToString(tex, { displayMode: display, throwOnError: false })
        } catch {
          return display ? `<div class="katex-display">${tex}</div>` : tex
        }
      }

      html = html
        // A display formula on its own line becomes `<p>%%MATH%%</p>`; unwrap it
        // so the block-level KaTeX isn't nested inside a <p> (invalid, and it
        // leaves stray empty paragraphs).
        .replace(/<p>\s*%%MATH(\d+)%%\s*<\/p>/g, (_, i) => renderMath(+i))
        .replace(/%%MATH(\d+)%%/g, (_, i) => renderMath(+i))

      ref.current.innerHTML = html
    })

    return () => {
      cancelled = true
    }
  }, [content])

  return <div ref={ref} className="prose-quantum" />
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  return (
    <div className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      <div className={cn(
        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 mt-0.5',
        isUser ? 'bg-quantum-500/20 text-quantum-300 border border-quantum-500/30' : 'bg-plasma-500/20 text-plasma-300 border border-plasma-500/30'
      )}>
        {isUser ? 'U' : 'Ψ'}
      </div>
      <div className={cn('max-w-[80%] rounded-xl px-4 py-3', isUser ? 'bg-quantum-500/10 border border-quantum-500/20' : 'bg-void-800 border border-plasma-500/15')}>
        {msg.status === 'pending' ? (
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <span className="w-4 h-4 border-2 border-plasma-500/30 border-t-plasma-400 rounded-full animate-spin" />
            Computing response...
          </div>
        ) : msg.role === 'assistant' ? (
          <KatexMessage content={msg.content} />
        ) : (
          <p className="text-sm text-slate-200 whitespace-pre-wrap">{msg.content}</p>
        )}
        {msg.status !== 'pending' && (
          <div className="text-xs text-slate-600 mt-2">
            {/* Assistant replies share a created_at with the user message they
                answer, so show when the answer actually completed instead. */}
            {relativeTime(msg.role === 'assistant' ? msg.updated_at ?? msg.created_at : msg.created_at)}
          </div>
        )}
      </div>
    </div>
  )
}

function TutorUI() {
  const searchParams = useSearchParams()
  const conceptId = searchParams.get('concept')
  const qc = useQueryClient()

  const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const
  type Level = (typeof DIFFICULTIES)[number]
  const diffParam = searchParams.get('difficulty')
  const initialDiff: Level = (DIFFICULTIES as readonly string[]).includes(diffParam ?? '')
    ? (diffParam as Level)
    : 'intermediate'

  const [difficulty, setDifficulty] = useState<Level>(initialDiff)
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [pendingMsgId, setPendingMsgId] = useState<string | null>(null)
  const [pollCount, setPollCount] = useState(0)
  // Optimistic overlay: the just-sent user message + a "typing" placeholder,
  // shown instantly so sending feels immediate instead of waiting for the
  // server round-trip. Cleared once the real messages arrive from the server.
  const [optimistic, setOptimistic] = useState<Message[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  const showOptimistic = useCallback((content: string) => {
    const now = new Date().toISOString()
    const base = { input_tokens: 0, output_tokens: 0, created_at: now, updated_at: now }
    setOptimistic([
      { id: `tmp-user-${now}`, role: 'user', content, status: 'completed', ...base },
      { id: `tmp-asst-${now}`, role: 'assistant', content: '', status: 'pending', ...base },
    ])
  }, [])

  const [mode, setMode] = useState<'chat' | 'guided'>(
    searchParams.get('mode') === 'guided' ? 'guided' : 'chat'
  )
  const [guidedSlug, setGuidedSlug] = useState<string | null>(null)
  // Mobile-only: the sidebar collapses into a slide-in drawer.
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Roadmap data for guided mode (public topic list grouped by track → branch → order).
  const { data: topicsPage } = useAllConcepts()
  const { data: branches } = useBranches()
  const visitedTopics = useConceptsStore((s) => s.visitedTopics)
  const visitedSet = useMemo(() => new Set(visitedTopics), [visitedTopics])

  const domains = useMemo<RoadmapDomain[]>(() => {
    const topics = topicsPage?.results ?? []
    const bs = branches ?? []
    return GUIDED_TRACKS.map(({ id, label }) => ({
      id,
      label,
      branches: bs
        .filter((b) => (b.track ?? 'quantum-physics') === id)
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((b) => ({
          slug: b.slug,
          name: b.name,
          color: b.color,
          topics: topics
            .filter((t) => t.category?.slug === b.slug)
            .slice()
            .sort((x, y) => (x.order ?? 0) - (y.order ?? 0)),
        }))
        .filter((b) => b.topics.length > 0),
    })).filter((d) => d.branches.length > 0)
  }, [topicsPage, branches])

  const orderedTopics = useMemo(
    () => domains.flatMap((d) => d.branches.flatMap((b) => b.topics)),
    [domains]
  )

  const { data: convList } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => aiApi.listConversations().then((r) => r.data.results),
  })

  const { data: activeConv } = useQuery({
    queryKey: ['conversation', activeConvId],
    queryFn: () => aiApi.getConversation(activeConvId!).then((r) => r.data),
    enabled: !!activeConvId,
    refetchInterval: pendingMsgId ? POLL_INTERVAL : false,
  })

  // Once the real messages land from the server, drop the optimistic overlay
  // so we never render both copies.
  useEffect(() => {
    if (optimistic.length && pendingMsgId && activeConv?.messages?.some((m) => m.id === pendingMsgId)) {
      setOptimistic([])
    }
  }, [activeConv, pendingMsgId, optimistic.length])

  // Detect when pending message completes
  useEffect(() => {
    if (!pendingMsgId || !activeConv?.messages) return
    const msg = activeConv.messages.find((m) => m.id === pendingMsgId)
    if (msg && msg.status !== 'pending') {
      setPendingMsgId(null)
      setPollCount(0)
    } else {
      setPollCount((c) => {
        if (c >= MAX_POLLS) {
          setPendingMsgId(null)
          toast.error('Response timed out. Please try again.')
          return 0
        }
        return c + 1
      })
    }
  }, [activeConv, pendingMsgId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConv?.messages, optimistic])

  const createConv = useMutation({
    mutationFn: () =>
      aiApi.createConversation({ concept: conceptId ?? undefined, difficulty }).then((r) => r.data),
    onSuccess: (conv) => {
      setActiveConvId(conv.id)
      qc.invalidateQueries({ queryKey: ['conversations'] })
    },
  })

  const sendMsg = useMutation({
    mutationFn: async (content: string) => {
      let convId = activeConvId
      if (!convId) {
        const conv = await aiApi.createConversation({ concept: conceptId ?? undefined, difficulty }).then((r) => r.data)
        setActiveConvId(conv.id)
        convId = conv.id
        qc.invalidateQueries({ queryKey: ['conversations'] })
      }
      return aiApi.sendMessage(convId, content).then((r) => r.data)
    },
    onSuccess: (data) => {
      setPendingMsgId(data.assistant_message_id)
      qc.invalidateQueries({ queryKey: ['conversation', activeConvId] })
    },
    onError: () => {
      setOptimistic([])
      toast.error('Failed to send message. Please try again.')
    },
  })

  // Guided mode: start (or restart) a lesson on a roadmap topic. Seeds a
  // concept-scoped conversation and sends a step-by-step teaching prompt.
  const startGuided = useCallback(
    async (topic: Concept) => {
      if (pendingMsgId || sendMsg.isPending || createConv.isPending) return
      setGuidedSlug(topic.slug)
      const prompt = `Guide me through the topic "${topic.title}" at a ${difficulty} level. Teach it step by step: start from what I need to know first, then the core idea, a short derivation where it helps, and a concrete example.`
      showOptimistic(prompt)
      try {
        const conv = await aiApi
          .createConversation({ concept: topic.id, difficulty })
          .then((r) => r.data)
        setActiveConvId(conv.id)
        qc.invalidateQueries({ queryKey: ['conversations'] })
        const res = await aiApi.sendMessage(conv.id, prompt).then((r) => r.data)
        setPendingMsgId(res.assistant_message_id)
        qc.invalidateQueries({ queryKey: ['conversation', conv.id] })
      } catch {
        setOptimistic([])
        toast.error('Could not start the guided lesson. Please try again.')
      }
    },
    [pendingMsgId, sendMsg.isPending, createConv.isPending, difficulty, qc, showOptimistic]
  )

  const guidedIndex = orderedTopics.findIndex((t) => t.slug === guidedSlug)
  const nextTopic = guidedIndex >= 0 ? orderedTopics[guidedIndex + 1] : undefined

  // What to render in the message list: server messages, plus the optimistic
  // overlay while we wait for the server to acknowledge the just-sent message.
  const serverMsgs = activeConv?.messages ?? []
  const serverHasPending = !!pendingMsgId && serverMsgs.some((m) => m.id === pendingMsgId)
  const displayMsgs = optimistic.length && !serverHasPending ? [...serverMsgs, ...optimistic] : serverMsgs
  const hasChat = !!activeConv || optimistic.length > 0

  const handleSend = useCallback(() => {
    const content = input.trim()
    if (!content || sendMsg.isPending || !!pendingMsgId) return
    setInput('')
    showOptimistic(content)
    sendMsg.mutate(content)
  }, [input, sendMsg, pendingMsgId, showOptimistic])

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Mobile drawer backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 top-16 z-30 bg-void-950/70 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}
      {/* Sidebar — mode toggle + conversation list / guided roadmap.
          Static column on desktop; slide-in drawer on mobile. */}
      <aside
        className={cn(
          'w-64 border-r border-quantum-800/20 flex flex-col shrink-0',
          'fixed top-16 bottom-0 left-0 z-40 bg-void-950/95 transition-transform duration-200',
          'md:static md:top-auto md:bottom-auto md:z-auto md:translate-x-0 md:bg-void-950/60',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-3 border-b border-quantum-800/20 grid grid-cols-2 gap-1">
          {(['chat', 'guided'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                'py-1.5 rounded-md text-xs font-medium capitalize transition-colors',
                mode === m ? 'bg-quantum-500/15 text-quantum-300' : 'text-slate-500 hover:text-slate-300'
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {mode === 'chat' ? (
          <>
            <div className="p-4 border-b border-quantum-800/20">
              <button
                onClick={() => {
                  createConv.mutate()
                  setSidebarOpen(false)
                }}
                disabled={createConv.isPending}
                className="btn-quantum w-full text-xs py-2"
              >
                + New conversation
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {convList?.map((c: Conversation) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setActiveConvId(c.id)
                    setSidebarOpen(false)
                  }}
                  className={cn(
                    'w-full text-left px-3 py-2.5 rounded-lg text-xs transition-all',
                    c.id === activeConvId
                      ? 'bg-quantum-500/10 border border-quantum-500/20 text-quantum-300'
                      : 'text-slate-500 hover:bg-void-800 hover:text-slate-300'
                  )}
                >
                  <div className="font-medium truncate">{c.title || 'Untitled conversation'}</div>
                  <div className="text-slate-600 mt-0.5">{relativeTime(c.updated_at)}</div>
                </button>
              ))}
              {!convList?.length && (
                <p className="text-xs text-slate-700 text-center mt-4 px-3">
                  No conversations yet. Ask the AI tutor something!
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-3">
            <p className="text-[11px] text-slate-500 mb-4 leading-relaxed">
              Pick a topic — the tutor teaches it step by step, then walks you to the next one.
            </p>
            <GuidedRoadmap
              domains={domains}
              activeSlug={guidedSlug ?? undefined}
              visited={visitedSet}
              onPick={(t) => {
                setSidebarOpen(false)
                startGuided(t)
              }}
              disabled={!!pendingMsgId || sendMsg.isPending}
            />
          </div>
        )}
      </aside>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile top bar — opens the drawer (mode toggle, conversations, roadmap) */}
        <div className="md:hidden flex items-center gap-3 px-4 py-2.5 border-b border-quantum-800/20 bg-void-950/80 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/20 transition-colors"
          >
            ☰
          </button>
          <span className="text-xs text-slate-400 truncate">
            {mode === 'guided'
              ? orderedTopics[guidedIndex]?.title ?? 'Guided path'
              : activeConv?.title || 'Conversations'}
          </span>
        </div>
        {hasChat ? (
          <>
            {mode === 'guided' && guidedSlug && (
              <div className="border-b border-quantum-800/20 px-6 py-2.5 flex items-center justify-between gap-3 bg-void-950/60">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-widest text-slate-600">Guided lesson</span>
                  <div className="text-sm text-quantum-200 font-medium truncate">
                    {orderedTopics[guidedIndex]?.title ?? 'Lesson'}
                  </div>
                </div>
                {nextTopic && (
                  <button
                    onClick={() => startGuided(nextTopic)}
                    disabled={!!pendingMsgId || sendMsg.isPending}
                    className="btn-ghost text-xs shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next: {nextTopic.title} →
                  </button>
                )}
              </div>
            )}
            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
              {displayMsgs.map((msg) => (
                <MessageBubble key={msg.id} msg={msg} />
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="border-t border-quantum-800/20 p-4 bg-void-950/80">
              <div className="flex gap-3 max-w-3xl mx-auto">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  rows={2}
                  disabled={!!pendingMsgId || sendMsg.isPending}
                  placeholder="Ask about quantum mechanics... (Enter to send, Shift+Enter for newline)"
                  className="input-quantum flex-1 resize-none py-2.5 text-sm"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || !!pendingMsgId || sendMsg.isPending}
                  className="btn-quantum px-4 py-2 self-end disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  →
                </button>
              </div>
            </div>
          </>
        ) : mode === 'guided' ? (
          // Guided empty state — prompt to pick a topic from the roadmap
          <div className="flex-1 flex flex-col items-center justify-center gap-5 px-6 text-center">
            <div className="text-5xl text-quantum-400/30">◈</div>
            <div>
              <h2 className="text-xl font-semibold text-white mb-2">Guided learning path</h2>
              <p className="text-sm text-slate-500 max-w-sm">
                Choose a topic from the roadmap on the left. The tutor teaches it step by step and
                then guides you to the next — Quantum Physics and Quantum Computing tracked separately.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] text-slate-600 font-mono uppercase tracking-widest">Teach at this level</span>
              <div className="flex gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border capitalize transition-all',
                      difficulty === d
                        ? 'border-quantum-500/50 bg-quantum-500/10 text-quantum-300'
                        : 'border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          // Empty state
          <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 text-center">
            <div className="text-6xl font-serif text-plasma-400/30">Ψ</div>
            <div>
              <h2 className="text-xl font-semibold text-white mb-2">AI Quantum Tutor</h2>
              <p className="text-sm text-slate-500 max-w-sm">
                Ask anything about quantum mechanics. Responses include LaTeX math rendered inline.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center max-w-lg">
              {[
                'What is the uncertainty principle?',
                'Explain wave-particle duality',
                'Derive the particle-in-a-box energy levels',
                'What is quantum entanglement?',
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => { setInput(q); }}
                  className="text-xs px-3 py-2 rounded-lg border border-plasma-500/20 text-plasma-400 hover:border-plasma-500/40 hover:bg-plasma-500/5 transition-all"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] text-slate-600 font-mono uppercase tracking-widest">Explain at this level</span>
              <div className="flex gap-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border capitalize transition-all',
                      difficulty === d
                        ? 'border-quantum-500/50 bg-quantum-500/10 text-quantum-300'
                        : 'border-white/5 text-slate-500 hover:border-white/10 hover:text-slate-300'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={() => createConv.mutate()} className="btn-plasma">
              Start conversation
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function TutorPage() {
  return (
    <AuthGuard>
      <Suspense>
        <TutorUI />
      </Suspense>
    </AuthGuard>
  )
}
