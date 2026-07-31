import { marked } from 'marked'

// ─────────────────────────────────────────────────────────────────────────────
// Tutor answer renderer: Markdown + LaTeX → sanitized HTML.
//
// The model's replies are Markdown with math, but real responses vary a lot in
// shape. This module normalizes that variety into clean, well-spaced HTML and
// is exercised by tutorMarkdown.test-style fixtures so edge cases stay covered:
//
//   • `$…$` / `$$…$$` AND `\(…\)` / `\[…\]` math delimiters
//   • bold section labels emitted on single lines (fold into one paragraph)
//   • `$` used as currency ("$5 and $10") must NOT parse as math
//   • fenced + inline code must never have their `$` treated as math
//   • tables must scroll horizontally instead of overflowing the bubble
//   • links open safely; raw HTML/script is neutralized
// ─────────────────────────────────────────────────────────────────────────────

const SECTION_HEADERS = ['In simple terms', 'In depth', 'Derivation', 'Example', 'Basics referenced']
const SECTION_HEADER_RE = new RegExp(
  `^[ \\t]*\\*\\*(${SECTION_HEADERS.join('|')})\\*\\*[ \\t]*[—–:-]?[ \\t]*`,
  'gm'
)

// Inline `$…$`: opener not preceded by `\` or `$`, not followed by whitespace;
// closer not preceded by whitespace and NOT followed by a digit — the digit
// guard is what stops "$5 and $10" (currency) from parsing as math.
const INLINE_MATH_RE = /(?<![\\$])\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/g
const DISPLAY_MATH_RE = /\$\$([\s\S]+?)\$\$/g

export type MathToken = { tex: string; display: boolean }
export type RenderMath = (tex: string, display: boolean) => string

/** Turn a tutor reply into HTML. `renderMath` renders one LaTeX span (e.g. KaTeX). */
export function renderTutorMarkdown(content: string, renderMath: RenderMath): string {
  const math: MathToken[] = []
  const stashMath = (tex: string, display: boolean) =>
    `%%MATH${math.push({ tex: tex.trim(), display }) - 1}%%`

  const code: string[] = []
  const stashCode = (raw: string) => `%%CODE${code.push(raw) - 1}%%`

  let src = content.replace(/\r\n/g, '\n')

  // 1. Protect code FIRST so `$` and `\(` inside it are never touched.
  src = src
    .replace(/```[\s\S]*?```/g, stashCode) // fenced blocks
    .replace(/`[^`\n]+`/g, stashCode) // inline code

  // 2. Normalize alternate LaTeX delimiters into `$`/`$$` (many models emit
  //    these). Trim inner whitespace so `\( E = mc^2 \)` → `$E = mc^2$` and the
  //    inline-math guard (no space after the opening `$`) still accepts it.
  src = src
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => `$$${tex.trim()}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => `$${tex.trim()}$`)

  // 3. Promote bold section labels to real `### ` headings (with spacing).
  src = src.replace(SECTION_HEADER_RE, '\n\n### $1\n\n')

  // 4. Extract math (display before inline) into placeholders.
  src = src
    .replace(DISPLAY_MATH_RE, (_, tex) => stashMath(tex, true))
    .replace(INLINE_MATH_RE, (_, tex) => stashMath(tex, false))

  // 5. Restore code so marked renders proper <pre>/<code>.
  src = src.replace(/%%CODE(\d+)%%/g, (_, i) => code[+i])

  // 6. Markdown → HTML. `breaks:true` keeps single newlines as line breaks.
  let html = marked.parse(src, { async: false, gfm: true, breaks: true }) as string

  // 7. Restore math. A display formula alone in a <p> is unwrapped so the
  //    block-level KaTeX is not (invalidly) nested inside a paragraph.
  const emit = (i: number) => renderMath(math[i].tex, math[i].display)
  html = html
    .replace(/<p>\s*%%MATH(\d+)%%\s*<\/p>/g, (_, i) => emit(+i))
    .replace(/%%MATH(\d+)%%/g, (_, i) => emit(+i))

  // 8. Presentation + safety fixups.
  html = wrapTables(html)
  html = safeLinks(html)
  html = neutralizeHtml(html)

  return html
}

/** Wrap tables so wide ones scroll instead of overflowing the chat bubble. */
function wrapTables(html: string): string {
  return html
    .replace(/<table>/g, '<div class="md-table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>')
}

/** Make links open in a new tab without leaking the opener. */
function safeLinks(html: string): string {
  return html.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer nofollow" ')
}

/** Strip the obvious XSS vectors an echoed AI reply could smuggle through. */
function neutralizeHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|embed|form)\b[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|form)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '') // inline event handlers
    .replace(/(href|src)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '$1="#"')
}
