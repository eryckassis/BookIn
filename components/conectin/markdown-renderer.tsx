"use client"

/**
 * markdown-renderer
 *
 * A purposefully small, dependency-free Markdown → React renderer
 * tuned for the ConectIn editor preview. Covers the features the
 * spec asks for (headings, lists, emphasis, inline / fenced code,
 * paragraph breaks) **plus** the obsidian-style `[[Wiki Link]]`
 * sugar, which is the entire reason we hand-rolled it instead of
 * pulling `react-markdown`.
 *
 * It is intentionally not spec-complete — if we eventually need
 * tables, images, footnotes or task-lists we'll swap this out for
 * `react-markdown`. Until then, this keeps the bundle lean and gives
 * us total control of the wiki-link affordance (resolved links get a
 * pink accent + hover underline, dangling ones are muted).
 */

import type { ReactNode } from "react"

interface Options {
  /** Lowercased note names used to resolve wiki-links. */
  knownNames: Set<string>
  /** Click handler invoked when the user taps a resolved wiki-link. */
  onOpenByName: (name: string) => void
}

interface Block {
  kind:
    | "heading"
    | "paragraph"
    | "list"
    | "code"
    | "hr"
    | "quote"
  level?: 1 | 2 | 3 | 4 | 5 | 6
  ordered?: boolean
  items?: string[]
  text?: string
  lang?: string
}

/**
 * Parse raw markdown into an array of block descriptors. We walk the
 * document line-by-line to keep this predictable.
 */
function toBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []

  let i = 0
  while (i < lines.length) {
    const line = lines[i]

    // Fenced code blocks — ```lang? ... ```
    const fence = /^\s*```(\w+)?\s*$/.exec(line)
    if (fence) {
      const lang = fence[1]
      const buf: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        buf.push(lines[i])
        i++
      }
      // Skip the closing fence (if any)
      if (i < lines.length) i++
      blocks.push({ kind: "code", text: buf.join("\n"), lang })
      continue
    }

    // Horizontal rule
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ kind: "hr" })
      i++
      continue
    }

    // Heading  #..###### text
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      blocks.push({
        kind: "heading",
        level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6,
        text: heading[2],
      })
      i++
      continue
    }

    // Block quote (single-line implementation)
    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""))
        i++
      }
      blocks.push({ kind: "quote", text: buf.join(" ") })
      continue
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""))
        i++
      }
      blocks.push({ kind: "list", ordered: false, items })
      continue
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""))
        i++
      }
      blocks.push({ kind: "list", ordered: true, items })
      continue
    }

    // Blank line — paragraph separator
    if (line.trim().length === 0) {
      i++
      continue
    }

    // Paragraph — collect consecutive non-blank lines
    const buf: string[] = [line]
    i++
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !/^(#{1,6}\s|\s*[-*+]\s+|\s*\d+\.\s+|\s*>\s?|\s*```)/.test(lines[i])
    ) {
      buf.push(lines[i])
      i++
    }
    blocks.push({ kind: "paragraph", text: buf.join(" ") })
  }

  return blocks
}

/**
 * Convert a single-line span of markdown into an array of React nodes.
 * Handles (in order): fenced `[[wiki-links]]` → inline code → bold →
 * italic → links. The helpers are kept local so there's no shared
 * mutable state between calls.
 */
function renderInline(
  text: string,
  options: Options,
  keyBase: string
): ReactNode[] {
  const nodes: ReactNode[] = []

  // Tokenise — we rebuild the string as an array of { kind, content }
  // tokens so the React transform below is a simple map().
  type Token =
    | { kind: "text"; content: string }
    | { kind: "wiki"; content: string }
    | { kind: "code"; content: string }
    | { kind: "bold"; content: string }
    | { kind: "italic"; content: string }
    | { kind: "link"; content: string; href: string }

  let input = text
  const tokens: Token[] = []

  // Greedy multi-pattern regex. Order matters: wiki-links win over
  // plain `[label](url)` links since their syntax is stricter.
  const pattern =
    /\[\[([^\[\]]+?)\]\]|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|\[([^\]]+)\]\(([^)]+)\)/g

  let lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(input)) !== null) {
    if (m.index > lastIndex) {
      tokens.push({ kind: "text", content: input.slice(lastIndex, m.index) })
    }
    if (m[1] !== undefined) {
      tokens.push({ kind: "wiki", content: m[1] })
    } else if (m[2] !== undefined) {
      tokens.push({ kind: "code", content: m[2] })
    } else if (m[3] !== undefined) {
      tokens.push({ kind: "bold", content: m[3] })
    } else if (m[4] !== undefined) {
      tokens.push({ kind: "bold", content: m[4] })
    } else if (m[5] !== undefined) {
      tokens.push({ kind: "italic", content: m[5] })
    } else if (m[6] !== undefined) {
      tokens.push({ kind: "italic", content: m[6] })
    } else if (m[7] !== undefined && m[8] !== undefined) {
      tokens.push({ kind: "link", content: m[7], href: m[8] })
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < input.length) {
    tokens.push({ kind: "text", content: input.slice(lastIndex) })
  }

  tokens.forEach((tok, idx) => {
    const key = `${keyBase}-${idx}`
    if (tok.kind === "text") {
      nodes.push(tok.content)
    } else if (tok.kind === "code") {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-white/10 text-[#FDA1CB] text-[0.85em] font-mono"
        >
          {tok.content}
        </code>
      )
    } else if (tok.kind === "bold") {
      nodes.push(
        <strong key={key} className="font-semibold text-white">
          {tok.content}
        </strong>
      )
    } else if (tok.kind === "italic") {
      nodes.push(
        <em key={key} className="italic text-white/85">
          {tok.content}
        </em>
      )
    } else if (tok.kind === "link") {
      nodes.push(
        <a
          key={key}
          href={tok.href}
          target="_blank"
          rel="noreferrer"
          className="text-[#FF77B5] underline underline-offset-2 decoration-[#FF77B5]/40 hover:decoration-[#FF77B5]"
        >
          {tok.content}
        </a>
      )
    } else if (tok.kind === "wiki") {
      const target = tok.content.trim()
      const resolved = options.knownNames.has(target.toLowerCase())
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => options.onOpenByName(target)}
          className={
            resolved
              ? "inline text-[#FF77B5] underline decoration-[#FF77B5]/50 underline-offset-2 hover:decoration-[#FF77B5] transition-colors"
              : "inline text-[#FDA1CB] italic decoration-dotted underline decoration-[#FDA1CB]/60 underline-offset-2 hover:text-white"
          }
          title={resolved ? "Abrir nota" : "Nota ainda não existe — clique para criar"}
        >
          {target}
        </button>
      )
    }
  })

  return nodes
}

export function renderMarkdownToReact(
  source: string,
  options: Options
): ReactNode {
  const blocks = toBlocks(source)

  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, idx) => {
        const key = `b-${idx}`
        if (block.kind === "heading") {
          const sizeClass =
            block.level === 1
              ? "text-3xl font-semibold"
              : block.level === 2
                ? "text-2xl font-semibold"
                : block.level === 3
                  ? "text-xl font-semibold"
                  : "text-lg font-semibold"
          const Tag = `h${block.level ?? 1}` as
            | "h1"
            | "h2"
            | "h3"
            | "h4"
            | "h5"
            | "h6"
          return (
            <Tag
              key={key}
              className={`${sizeClass} text-white tracking-tight`}
            >
              {renderInline(block.text ?? "", options, key)}
            </Tag>
          )
        }
        if (block.kind === "paragraph") {
          return (
            <p
              key={key}
              className="text-[14.5px] leading-7 text-white/80 text-pretty"
            >
              {renderInline(block.text ?? "", options, key)}
            </p>
          )
        }
        if (block.kind === "list") {
          const ListTag = block.ordered ? "ol" : "ul"
          return (
            <ListTag
              key={key}
              className={
                block.ordered
                  ? "list-decimal list-inside space-y-1.5 text-[14.5px] text-white/80"
                  : "list-disc list-inside space-y-1.5 text-[14.5px] text-white/80"
              }
            >
              {(block.items ?? []).map((item, itemIdx) => (
                <li key={`${key}-i-${itemIdx}`} className="leading-6">
                  {renderInline(item, options, `${key}-i-${itemIdx}`)}
                </li>
              ))}
            </ListTag>
          )
        }
        if (block.kind === "code") {
          return (
            <pre
              key={key}
              className="rounded-md bg-black/60 border border-white/10 p-4 overflow-x-auto"
            >
              <code
                className="font-mono text-[12.5px] leading-5 text-[#FDA1CB]"
                data-lang={block.lang ?? undefined}
              >
                {block.text}
              </code>
            </pre>
          )
        }
        if (block.kind === "quote") {
          return (
            <blockquote
              key={key}
              className="border-l-2 border-[#FF77B5]/60 pl-4 text-white/70 italic"
            >
              {renderInline(block.text ?? "", options, key)}
            </blockquote>
          )
        }
        if (block.kind === "hr") {
          return (
            <hr
              key={key}
              className="border-0 border-t border-white/10 my-2"
            />
          )
        }
        return null
      })}
    </div>
  )
}
