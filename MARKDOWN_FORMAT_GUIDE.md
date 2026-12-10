# Website Content Formatting Guide

Your website now supports **full markdown rendering** with proper styling across all pages (concepts, chat, quizzes, etc.).

## What's Implemented

✅ **Bold formatting**: `**text**` → rendered as bold, white text
✅ **Italic formatting**: `*text*` → rendered as italic, light text
✅ **Math**: `$inline$` and `$$display$$` → KaTeX rendering
✅ **Glossary links**: `[[term-slug]]` → hover tooltips
✅ **Paragraph breaks**: double newlines (`\n\n`) → separate paragraphs
✅ **Chat responses**: Already uses `marked.js` for full markdown

## Formatting Rules

### 1. Bold for Key Terms
Use `**bold**` for:
- Technical concepts being introduced
- Important conclusions
- Names of principles/laws
- Critical distinctions

**Before:**
> Fire particles one at a time at a barrier with two narrow openings. Classically you would expect two bright bands behind the slits.

**After:**
> Fire **particles one at a time** at a barrier with two narrow openings. Classically you would expect two **bright bands behind the slits**.

### 2. Italic for Emphasis
Use `*italic*` for:
- Thought experiments or scenarios
- Emphasized asides
- Subtle distinctions

**Example:**
> But *no usable signal travels*: each side alone sees pure randomness.

### 3. Math in Context
Wrap key equations with `$...$`:

**Before:**
> A qubit lives as α|0⟩ + β|1⟩.

**After:**
> A qubit lives as $α|0⟩ + β|1⟩$.

This renders properly and is searchable.

### 4. Glossary Markers
Link to glossary terms with `[[slug]]`:

```
The **Born rule** (see [[born-rule]]) fixes the odds.
```

Or with custom text:
```
The **Born rule** (see [[born-rule|probability rule]]) fixes the odds.
```

### 5. Paragraph Structure
Always separate paragraphs with **double newlines**:

```python
[
    "First paragraph with **bold terms** and $math$.",
    "Second paragraph explaining the consequence.",
    "Third paragraph with practical application.",
]
```

## Applied Concepts

The first 3 concepts have been fully formatted as examples:
- `double_slit` ✅
- `superposition` ✅
- `entanglement` ✅

Use these as templates for the rest of the 100+ concepts.

## Applying to All Seed Files

To reformat all concepts, edit the seed files in:
```
backend/apps/concepts/management/commands/
  - seed_concepts.py (13 core concepts)
  - populate_foundations.py
  - populate_atomic.py
  - populate_quantum_information.py
  - populate_condensed.py
  - populate_qft.py
  - populate_interpretations.py
  - populate_gravity.py
  - populate_biology.py
  - populate_qc_foundations.py
  - populate_qc_algorithms.py
  - populate_qc_frontier.py
  - populate_qc_practicum_ec.py
```

Then reseed:
```bash
cd backend
./venv/bin/python manage.py seed_concepts
./venv/bin/python manage.py populate_qc_foundations
# ... (run each populate_* command without the .py suffix)
```

## Example: Well-Formatted Concept

```python
(
    "quantum_advantage",
    "Quantum Advantage",
    "quantum-computing",
    "advanced",
    "Performing a task infeasible for any classical computer.",
    "",
    [
        "**Quantum advantage** (or the older term *supremacy*) means performing some task infeasible for any classical computer in reasonable time. The demonstrations to date are **sampling tasks**: **random circuit sampling** (Google's Sycamore) and **boson sampling** (photonic experiments). These are strong evidence that quantum devices can outrun classical simulation on *some* task.",

        "The crucial distinction is **contrived vs useful**. Sampling from a random circuit's output distribution has no known application — it was chosen precisely because it is hard to simulate, not because anyone wants the answer. A *practical* advantage on a problem people care about (chemistry, optimization) has **not** yet been demonstrated.",

        "The story is also a moving target: improved **classical algorithms** and better use of supercomputers have repeatedly narrowed or overturned specific advantage claims. The defensible position is that provable **asymptotic speedups** exist for particular problems — **Shor** (exponential for factoring), **Grover** (quadratic for search), and **quantum simulation** — while broad claims of universal exponential speedups are overstated.",
    ],
),
```

## Frontend Display

### Concept Page
- Explanations render at `src/app/concepts/[id]/page.tsx` (via `GlossaryText` → `MarkdownProse`)
- Bold text: `font-semibold text-white`
- Italic text: `italic text-slate-200`

### AI Tutor Chat
- Already uses `marked.js` at `src/lib/tutorMarkdown.ts`
- Your LLM replies automatically render with markdown, bold, italic, etc.

### Quiz & Other Pages
- All components using `GlossaryText` now get markdown support

## Deployment

After updating seed files:
1. Commit changes
2. Reseed database: `python manage.py seed_concepts` (+ other populate commands)
3. No frontend changes needed — already live
4. Old content without markdown still renders correctly (backward compatible)
