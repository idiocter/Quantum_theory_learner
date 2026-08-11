'use client'
import { MarkdownProse } from '@/components/ui/MarkdownProse'

/**
 * Backward-compatible wrapper for MarkdownProse.
 * Now supports markdown formatting (**bold**, *italic*) in addition to
 * KaTeX math and glossary markers.
 */
export function GlossaryText({
  content,
  className,
}: {
  content: string
  className?: string
}) {
  return <MarkdownProse content={content} className={className} />
}
